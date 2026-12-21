const commandLineArgs = require("command-line-args")
const commandLineUsage = require("command-line-usage")
const {Moneyhub} = require("../../src/index")
const config = require("../config")

const optionDefinitions = [
  {name: "userId", alias: "u", type: String, description: "required"},
  {name: "step", alias: "s", type: String, description: "report or detect"},
  {name: "accountId", alias: "a", type: String, description: "optional, default: every account of the user"},
  {name: "help", alias: "h", type: Boolean, description: "show the setup and test steps"},
]

const command = "npm run ts-node -- examples/affordability/income-source-changed.js"
// Raw, so commands do not wrap and stay easy to copy. No braces: the text is a chalk template.
const section = (header, lines) => ({header, raw: true, content: lines.map((line) => `  ${line}`).join("\n")})

const guide = () => commandLineUsage([
  section("incomeSourceChanged webhook test", [
    "Tests the incomeSourceChanged webhook. The nightly regular transactions run sends it when the",
    "main paycheck series has a different payer than the main income of the user's latest complete",
    "affordability report. This script starts that run for you. It does not run on a sync.",
  ]),
  section("Before you run it", [
    "- Copy examples/config.example.js to examples/config.js and add your API client. Use Node 22.",
    "- Give the API client these scopes:",
    "    affordability:read affordability:write accounts:read transactions:read:all",
    "    regular_transactions:read regular_transactions:write",
    "- Give the API client an immediate webhook URL, and add the incomeSourceChanged webhook event.",
    "  It has no settings.",
    "- Connect a test bank to a user of the API client. Use a client that is not on the",
    "  data enrichment engine (DEE).",
    "- The user needs a monthly paycheck from payer A, with a counterparty, for at least 3 months.",
  ]),
  section("Run it", [
    "1. Make an affordability report and wait until it is complete:",
    `   ${command} -u <userId> --step report`,
    "2. Add 3 or more monthly paychecks from a different payer B, with a higher amount than payer A.",
    "   For the mock bank, use Mock data in Admin Portal. The payers need counterparties.",
    "   Check them in Admin Portal > Global counterparties.",
    "3. Run regular transaction detection. The script prints each series and its counterparty:",
    `   ${command} -u <userId> --step detect`,
    "4. Check Admin Portal > API users > the user > Webhooks. Expect one webhook.",
    "",
    "The same new payer sends one webhook. To test again, use a payer C, or make a new report.",
  ]),
  section("Optional negative tests: none may send a webhook", [
    "- Same payer: in step 2, use payer A again. A job change with the same payroll payer does not send.",
    "- Lower amount: in step 2, use a payer B paycheck with a lower amount than payer A. It is not the main series.",
    "- No payer: in step 2, use a paycheck with no counterparty.",
  ]),
  {header: "Options", optionList: optionDefinitions},
])

const {userId, step, accountId, help} = commandLineArgs(optionDefinitions)

const report = async (moneyhub) => {
  const {data} = await moneyhub.createAffordability({userId})
  console.log(`Report ${data.id} requested at ${data.requestedAt}. Status: ${data.status}.`)
  console.log("\nNext: wait until the report is complete, then add the paychecks from the new payer. Then run:")
  console.log(`  ${command} -u ${userId} --step detect`)
}

const detect = async (moneyhub) => {
  const {data: accounts} = await moneyhub.getAccounts({userId})
  const ids = accountId ? [accountId] : accounts.map(({id}) => id)
  if (!ids.length) throw new Error("The user has no accounts. Connect a test bank first.")

  for (const id of ids) {
    const {data: series} = await moneyhub.detectRegularTransactions({userId, accountId: id})
    console.log(`\nAccount ${id}: ${series && series.length ? series.length : "no"} series`)
    ;(series || []).forEach((s) => console.log("series:", JSON.stringify(s)))
  }
  console.log("\nExpected: one incomeSourceChanged webhook when the main paycheck series has a new payer.")
  console.log(`Check: Admin Portal > API users > ${userId} > Webhooks.`)
}

const start = async () => {
  const moneyhub = await Moneyhub(config)
  await (step === "report" ? report(moneyhub) : detect(moneyhub))
}

if (help) {
  console.log(guide())
} else if (userId && ["report", "detect"].includes(step)) {
  start().catch((e) => {
    console.error(e.response ? e.response.body : e)
    process.exitCode = 1
  })
} else {
  console.log(guide())
  console.error("Pass -u <userId> and --step report or --step detect. Start with --step report.")
  process.exitCode = 1
}
