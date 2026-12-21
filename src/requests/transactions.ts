import {RequestsParams} from "../request"
import {TransactionsRequests} from "./types/transactions"

const readScope = (includeGeotags?: boolean) =>
  includeGeotags ? "transactions:read:all geotags:read" : "transactions:read:all"

export default ({config, request}: RequestsParams): TransactionsRequests => {
  const {resourceServerUrl} = config

  return {
    getTransactions: ({userId, params, includeGeotags}, options) =>
      request(`${resourceServerUrl}/transactions`, {
        searchParams: params,
        cc: {
          scope: readScope(includeGeotags),
          sub: userId,
        },
        options,
      }),
    getUnenrichedTransactions: ({userId, params}, options) =>
      request(`${resourceServerUrl}/transactions/unenriched`, {
        searchParams: params,
        cc: {
          scope: "transactions_unenriched:read:all",
          sub: userId,
        },
        options,
      }),
    getUnenrichedTransaction: ({userId, transactionId}, options) =>
      request(`${resourceServerUrl}/transactions/unenriched/${transactionId}`, {
        cc: {
          scope: "transactions_unenriched:read:all",
          sub: userId,
        },
        options,
      }),
    getTransaction: ({userId, transactionId, includeGeotags}, options) =>
      request(`${resourceServerUrl}/transactions/${transactionId}`, {
        cc: {
          scope: readScope(includeGeotags),
          sub: userId,
        },
        options,
      }),
    addTransaction: ({userId, transaction}, options) =>
      request(`${resourceServerUrl}/transactions`, {
        method: "POST",
        cc: {
          scope: "transactions:read:all transactions:write:all",
          sub: userId,
        },
        body: transaction,
        options,
      }),
    addTransactions: ({userId, transactions, params = {}}, options) =>
      request(`${resourceServerUrl}/transactions-collection`, {
        method: "POST",
        searchParams: params,
        cc: {
          scope: "transactions:read:all transactions:write:all",
          sub: userId,
        },
        body: transactions,
        options,
      }),
    updateTransaction: ({userId, transactionId, transaction}, options) =>
      request(`${resourceServerUrl}/transactions/${transactionId}`, {
        method: "PATCH",
        cc: {
          scope: "transactions:read:all transactions:write:all",
          sub: userId,
        },
        body: transaction,
        options,
      }),
    deleteTransaction: ({userId, transactionId}, options) =>
      request(`${resourceServerUrl}/transactions/${transactionId}`, {
        method: "DELETE",
        cc: {
          scope: "transactions:write:all",
          sub: userId,
        },
        returnStatus: true,
        options,
      }),
  }
}
