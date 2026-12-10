const commandLineArgs = require("command-line-args")
const commandLineUsage = require("command-line-usage")
const {Moneyhub} = require("../../src/index")
const config = require("../config")

const optionDefinitions = [
  {name: "userId", alias: "u", type: String, description: "required"},
  {
    name: "insights",
    alias: "i",
    type: String,
    description: "optional comma-separated insight names",
  },
]

const usage = commandLineUsage(
  {
    header: "Options",
    optionList: optionDefinitions,
  },
)
console.log(usage)

const options = commandLineArgs(optionDefinitions)

const start = async () => {
  try {
    const moneyhub = await Moneyhub(config)

    const result = await moneyhub.getInsights({
      userId: options.userId,
      params: options.insights ? {insights: options.insights} : {},
    })
    console.log(JSON.stringify(result, null, 2))
  } catch (e) {
    console.log(e, e.response?.body)
  }
}

start()