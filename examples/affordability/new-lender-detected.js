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

const command = "npm run ts-node -- examples/affordability/new-lender-detected.js"
// Raw, so commands do not wrap and stay easy to copy. No braces: the text is a chalk template.
const section = (header, lines) => ({header, raw: true, content: lines.map((line) => `  ${line}`).join("\n")})

const guide = () => commandLineUsage([
  section("New lender detected webhook test", [
    "Tests the newLenderDetected webhook. A sync must bring in a payment to or from a lender",
    "that is not on the user's latest affordability report. Transactions added through the API",
    "do not send it, so the user needs a bank connection.",
  ]),
  section("Before you run it", [
    "- Copy examples/config.example.js to examples/config.js and add your API client. Use Node 22.",
    "- Give the API client these scopes:",
    "    affordability:read affordability:write connection:read accounts:read accounts:write:all",
    "    transactions:read:all",
    "- Give the API client an immediate webhook URL, and add the newLenderDetected webhook event.",
    "- Connect a test bank to a user of the API client.",
  ]),
  section("Run it", [
    "1. Make an affordability report:",
    `   ${command} -u <userId> --step report`,
    "2. Add a transaction dated today from a lender, for example +500.00 \"LENDING STREAM\".",
    "   For the mock bank, use Mock data in Admin Portal.",
    "   The lender must have a primary loan type: Unsecured, Secured, High Cost Short Term Credit",
    "   or Buy Now Pay Later. Check it in Admin Portal > Global counterparties.",
    "3. Sync. The script waits for the new transaction and prints its counterparty:",
    `   ${command} -u <userId> --step sync`,
    "4. Check Admin Portal > API users > the user > Webhooks. Expect one webhook.",
    "",
    "Each lender sends one webhook. For the next test, use a lender with no payment since the report.",
  ]),
  section("Optional negative tests: none may send a webhook", [
    "- Same lender again: add a 2nd transaction from that lender, then do step 3.",
    "- Lender on the report: do step 1, add a 2nd transaction from that lender, then do step 3.",
    "- Not a lender: in step 2, use a description that matches no company, or a debt collection",
    "  agency. A debt collector can send debtCollectionPayment instead, if the client has it.",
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
  console.log("\nNext: add a lender transaction dated today to the connected account. Then run:")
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
  console.log("\nExpected: one newLenderDetected webhook for a new lender that is not on the latest report.")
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
