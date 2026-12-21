const commandLineArgs = require("command-line-args")
const commandLineUsage = require("command-line-usage")
const {Moneyhub} = require("../../src/index")
const config = require("../config")

const optionDefinitions = [
  {name: "userId", alias: "u", type: String, description: "required"},
  {name: "connectionId", alias: "c", type: String, description: "optional, default: every connection of the user"},
  {name: "help", alias: "h", type: Boolean, description: "show the setup and test steps"},
]

const command = "npm run ts-node -- examples/affordability/large-transaction.js"
// Raw, so commands do not wrap and stay easy to copy. No braces: the text is a chalk template.
const section = (header, lines) => ({header, raw: true, content: lines.map((line) => `  ${line}`).join("\n")})

const guide = () => commandLineUsage([
  section("largeTransaction webhook test", [
    "Tests the largeTransaction webhook. A sync must bring in a transaction over the client's",
    "amount_threshold. Transactions added through the API do not send it, so the user needs",
    "a bank connection. This test needs no affordability report.",
  ]),
  section("Before you run it", [
    "- Copy examples/config.example.js to examples/config.js and add your API client. Use Node 22.",
    "- Give the API client these scopes:",
    "    affordability:read affordability:write connection:read accounts:read accounts:write:all",
    "    transactions:read:all",
    "- Give the API client an immediate webhook URL, and add the largeTransaction webhook event.",
    "- Set the largeTransaction setting amount_threshold in pounds, for example 5000.",
    "- Connect a test bank to a user of the API client.",
  ]),
  section("Run it", [
    "1. Add a transaction dated today over the threshold, for example 7500.00 when the threshold is 5000.",
    "   For the mock bank, use Mock data in Admin Portal.",
    "2. Sync. The script waits for the new transaction and prints its counterparty:",
    `   ${command} -u <userId>`,
    "3. Check Admin Portal > API users > the user > Webhooks. Expect one webhook.",
    "",
    "Each large transaction sends one webhook.",
  ]),
  section("Optional negative tests: none may send a webhook", [
    "- Under the threshold: add a transaction of 4999.00, then sync. No webhook.",
    "- Same transaction again: sync a second time. No new webhook.",
  ]),
  {header: "Options", optionList: optionDefinitions},
])

const {userId, connectionId, help} = commandLineArgs(optionDefinitions)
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
  console.log("\nExpected: one largeTransaction webhook for each transaction over the threshold.")
  console.log(`Check: Admin Portal > API users > ${userId} > Webhooks.`)
}

const start = async () => {
  const moneyhub = await Moneyhub(config)
  await sync(moneyhub)
}

if (help) {
  console.log(guide())
} else if (userId) {
  start().catch((e) => {
    console.error(e.response ? e.response.body : e)
    process.exitCode = 1
  })
} else {
  console.log(guide())
  console.error("Pass -u <userId>.")
  process.exitCode = 1
}
