const commandLineArgs = require("command-line-args")
const commandLineUsage = require("command-line-usage")
const {Moneyhub} = require("../../src/index")
const config = require("../config")

const optionDefinitions = [
  {name: "userId", alias: "u", type: String, description: "required"},
  {name: "step", alias: "s", type: String, description: "report or sync"},
  {name: "connectionId", alias: "c", type: String, description: "optional, default: every connection of the user"},
  {name: "help", alias: "h", type: Boolean, description: "show the setup and test steps"},
]

const command = "npm run ts-node -- examples/affordability/gambling-spike.js"
// Raw, so commands do not wrap and stay easy to copy. No braces: the text is a chalk template.
const section = (header, lines) => ({header, raw: true, content: lines.map((line) => `  ${line}`).join("\n")})

const guide = () => commandLineUsage([
  section("gamblingSpike webhook test", [
    "Tests the gamblingSpike webhook. A sync must take the user's gambling spend over the client's",
    "limit for the last 7 or 30 days. Only syncs that cross the limit send it.",
    "Transactions added through the API do not send it, so the user needs a bank connection.",
  ]),
  section("Before you run it", [
    "- Copy examples/config.example.js to examples/config.js and add your API client. Use Node 22.",
    "- Give the API client these scopes:",
    "    affordability:read affordability:write connection:read accounts:read accounts:write:all",
    "    transactions:read:all",
    "- Give the API client an immediate webhook URL, and add the gamblingSpike webhook event.",
    "- Set the gamblingSpike settings, for example period_days 30 and amount_threshold 200.",
    "  Set one of amount_threshold or percentage_of_income, not both.",
    "- Connect a test bank to a user of the API client.",
  ]),
  section("Run it", [
    "1. Make an affordability report:",
    `   ${command} -u <userId> --step report`,
    "2. Add a gambling payment dated today that is under the limit, for example -150.00 \"BET365\".",
    "   For the mock bank, use Mock data in Admin Portal. The amount must be negative.",
    "   The counterparty must be a gambling company. Check it in Admin Portal > Global counterparties.",
    "3. Sync. Expect no webhook, because the total is under the limit:",
    `   ${command} -u <userId> --step sync`,
    "4. Add a 2nd gambling payment dated today, for example -100.00 \"BET365\". Now the total is over the limit.",
    "5. Sync again. The script waits for the new transaction and prints its counterparty:",
    `   ${command} -u <userId> --step sync`,
    "6. Check Admin Portal > API users > the user > Webhooks. Expect one webhook, from step 5 only.",
    "",
    "The webhook is sent when a sync takes the total from under the limit to over it.",
    "While the total stays over, later syncs send nothing.",
  ]),
  section("Optional negative tests: none may send a webhook", [
    "- Already over: add a 3rd payment and sync. No new webhook.",
    "- Money in: add +300.00 \"BET365\" (winnings) while under the limit. No webhook.",
    "- Exactly the limit: make the total exactly 200.00. No webhook.",
  ]),
  {header: "Options", optionList: optionDefinitions},
])

const {userId, step, connectionId, help} = commandLineArgs(optionDefinitions)
const today = new Date().toISOString().slice(0, 10)
const POLL_SECONDS = 5
// Enrichment can retry for more than a minute before the new transactions are saved.
const WAIT_SECONDS = 180

const sleep = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000))

const getTodaysTransactions = async (moneyhub) => {
  const {data} = await moneyhub.getTransactions({userId, params: {startDate: today, limit: 100}})
  return data
}

// The sync goes on in the background. New transactions are saved after enrichment,
// so they already have their counterparty when they show up.
const waitForNewTransactions = async (moneyhub, isNew) => {
  process.stdout.write("Waiting for new transactions")
  let transactions = []
  for (let waited = 0; waited < WAIT_SECONDS; waited += POLL_SECONDS) {
    await sleep(POLL_SECONDS)
    process.stdout.write(".")
    transactions = await getTodaysTransactions(moneyhub)
    if (transactions.some(isNew)) break
  }
  console.log("")
  if (!transactions.some(isNew)) console.log(`No new transactions after ${WAIT_SECONDS} seconds.`)
  return transactions
}

const report = async (moneyhub) => {
  const {data} = await moneyhub.createAffordability({userId})
  console.log(`Report ${data.id} requested at ${data.requestedAt}. Status: ${data.status}.`)
  console.log("\nNext: add the test transaction dated today to the connected account. Then run:")
  console.log(`  ${command} -u ${userId} --step sync`)
}

const sync = async (moneyhub) => {
  const {data: connections} = await moneyhub.getUserConnections({userId})
  const ids = connectionId ? [connectionId] : connections.map(({id}) => id)
  if (!ids.length) throw new Error("The user has no connections. Connect a test bank first.")

  const before = new Set((await getTodaysTransactions(moneyhub)).map(({id}) => id))
  const isNew = ({id}) => !before.has(id)
  for (const id of ids) {
    const result = await moneyhub.syncUserConnection({userId, connectionId: id})
    console.log(`Synced ${id}:`, JSON.stringify(result.data || result))
  }

  const transactions = await waitForNewTransactions(moneyhub, isNew)
  console.log(`\nTransactions dated ${today}:`)
  transactions.forEach((transaction) => {
    const {id, amount, longDescription, counterpartyId} = transaction
    const label = isNew(transaction) ? "  (new)" : ""
    console.log(`  ${id}  ${amount.value / 100}  ${longDescription}  counterparty: ${counterpartyId || "none"}${label}`)
  })
  console.log("\nExpected: one gamblingSpike webhook, on the sync that took the total over the limit.")
  console.log(`Check: Admin Portal > API users > ${userId} > Webhooks.`)
}

const start = async () => {
  const moneyhub = await Moneyhub(config)
  await (step === "report" ? report(moneyhub) : sync(moneyhub))
}

if (help) {
  console.log(guide())
} else if (userId && ["report", "sync"].includes(step)) {
  start().catch((e) => {
    console.error(e.response ? e.response.body : e)
    process.exitCode = 1
  })
} else {
  console.log(guide())
  console.error("Pass -u <userId> and --step report or --step sync. Start with --step report.")
  process.exitCode = 1
}
