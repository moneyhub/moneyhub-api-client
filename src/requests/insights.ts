import {RequestsParams} from "../request"
import {InsightsRequests} from "./types/insights"
import * as R from "ramda"

export default ({config, request}: RequestsParams): InsightsRequests => {
  const {resourceServerUrl} = config

  return {
    getInsights: ({userId, params = {}}, options) =>
      request(`${resourceServerUrl}/insights`, {
        searchParams: R.reject(R.isNil)(params),
        cc: {
          scope: "insights:read",
          sub: userId,
        },
        options,
      }),
  }
}
