import {ApiResponse, ExtraOptions} from "../../request"
import {Insights, InsightsSearchParams} from "../../schema/insights"

export interface InsightsRequests {
  getInsights: ({
    userId,
    params,
  }: {
    userId?: string
    params?: InsightsSearchParams
  }, options?: ExtraOptions) => Promise<ApiResponse<Insights>>
}
