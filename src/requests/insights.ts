import {RequestsParams} from "../request"
import {InsightsRequests} from "./types/insights"

export default ({config, request}: RequestsParams): InsightsRequests => {
  const {resourceServerUrl} = config

  return {
    getInsights: ({userId}, options) =>
      request(`${resourceServerUrl}/insights`, {
        cc: {
          scope: "insights:read",
          sub: userId,
        },
        options,
      }),
  }
}
