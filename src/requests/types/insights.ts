import {ApiResponse, ExtraOptions} from "../../request"
import {Insights} from "../../schema/insights"

export interface InsightsRequests {
  getInsights: ({
    userId,
  }: {
    userId?: string
  }, options?: ExtraOptions) => Promise<ApiResponse<Insights>>
}
