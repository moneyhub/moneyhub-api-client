const commandLineArgs = require("command-line-args")
const commandLineUsage = require("command-line-usage")
const {Moneyhub} = require("../../src/index")
const config = require("../config")

const optionDefinitions = [
  {name: "balance", alias: "b", type: Number, defaultValue: 1248.85, description: "account balance in pounds, default 1248.85"},
  {name: "repayment", alias: "r", type: Number, defaultValue: 1500, description: "monthly loan repayment in pounds, default 1500"},
  {name: "dueInDays", alias: "d", type: Number, defaultValue: 4, description: "days until the next repayment, default 4"},
  {name: "help", alias: "h", type: Boolean, description: "show the setup and test steps"},
]

const command = "npm run ts-node -- examples/regular-transactions/low-balance-before-repayment.js"
// Raw, so commands do not wrap and stay easy to copy. No braces: the text is a chalk template.
const section = (header, lines) => ({header, raw: true, content: lines.map((line) => `  ${line}`).join("\n")})

const guide = () => commandLineUsage([
  section("Low balance before repayment webhook test", [
    "Creates a user who should get the lowBalanceBeforeRepayment webhook. One run does all the setup:",
    "1. Creates a user with a manual current account that holds --balance.",
    "2. Adds 6 monthly loan repayments of --repayment. The next one is due in --dueInDays days.",
    "3. Runs regular transaction detection. This starts the webhook check straight away.",
  ]),
  section("Before you run it", [
    "- Copy examples/config.example.js to examples/config.js and add your API client. Use Node 22.",
    "- Give the API client these scopes:",
    "    user:create categories:read accounts:read accounts:write:all transactions:read:all",
    "    transactions:write:all regular_transactions:read regular_transactions:write",
    "- Add the lowBalanceBeforeRepayment webhook event to the API client,",
    "  with days_before of --dueInDays or more.",
  ]),
  section("Run it", [
    command,
    "Then check Admin Portal > API users > the printed user > Webhooks. Expect one webhook.",
    "",
    "Negative test: the balance covers the repayment, so no webhook must arrive.",
    `${command} --balance 2000`,
  ]),
  {header: "Options", optionList: optionDefinitions},
])
const {balance, repayment, dueInDays, help} = commandLineArgs(optionDefinitions)

const pence = (pounds) => Math.round(pounds * 100)
const isoDate = (date) => date.toISOString().slice(0, 10)

// Same day of the month, or the last day of a shorter month (31 Jan -> 30 Nov, not 1 Dec).
const monthsBefore = (date, months) => {
  const result = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - months, 1))
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate()
  result.setUTCDate(Math.min(date.getUTCDate(), lastDay))
  return result
}

// The next repayment is due in dueInDays, so the last one was a month before that.
const repaymentDates = () => {
  const due = new Date()
  due.setUTCDate(due.getUTCDate() + dueInDays)
  return [1, 2, 3, 4, 5, 6].map((months) => isoDate(monthsBefore(due, months)))
}

const start = async () => {
  const moneyhub = await Moneyhub(config)

  const {userId} = await moneyhub.registerUser({clientUserId: `low-balance-${Date.now()}`})
  console.log("userId:", userId)

  const {data: categories} = await moneyhub.getCategories({userId, params: {type: "personal"}})
  const loans = categories.find(({key}) => key === "loans")
  if (!loans) throw new Error("No loans category in getCategories")

  const {data: account} = await moneyhub.createAccount({
    userId,
    account: {
      accountName: "Low balance test account",
      providerName: "Low balance test",
      type: "cash:current",
      accountType: "personal",
      balance: {date: isoDate(new Date()), amount: {value: pence(balance)}},
    },
  })
  console.log("accountId:", account.id)

  const dates = repaymentDates()
  await moneyhub.addTransactions({
    userId,
    transactions: dates.map((date) => ({
      accountId: account.id,
      amount: {value: -pence(repayment)},
      categoryId: loans.categoryId,
      categoryIdConfirmed: true,
      longDescription: "ACME FINANCE LOAN REPAYMENT",
      shortDescription: "ACME FINANCE LOAN",
      status: "posted",
      date: `${date}T12:00:00.000Z`,
    })),
  })
  console.log(`Added ${dates.length} repayments of £${repayment}: ${dates.join(", ")}`)

  const {data: series} = await moneyhub.detectRegularTransactions({userId, accountId: account.id})
  if (!series || !series.length) {
    console.log("Detection found no series, so no webhook will fire.")
    return
  }
  series.forEach((s) => console.log("series:", JSON.stringify(s)))

  console.log(balance < repayment
    ? `\nExpected: one lowBalanceBeforeRepayment webhook for user ${userId}` +
      ` (balance £${balance}, repayment £${repayment}, due in ${dueInDays} days).`
    : `\nExpected: no webhook, because the balance £${balance} covers the repayment £${repayment}.`)
  console.log(`Check: Admin Portal > API users > ${userId} > Webhooks.`)
}

if (help) {
  console.log(guide())
} else {
  start().catch((e) => {
    console.error(e.response ? e.response.body : e)
    process.exitCode = 1
  })
}
