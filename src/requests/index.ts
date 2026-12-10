import {RequestsParams} from "../request"

import accounts from "./accounts"
import affordability from "./affordability"
import authRequests from "./auth-requests"
import beneficiaries from "./beneficiaries"
import categories from "./categories"
import notificationThresholds from "./notification-thresholds"
import osip from "./osip"
import payees from "./payees"
import payments from "./payments"
import payLinks from "./pay-links"
import projects from "./projects"
import recurringPayments from "./recurring-payments"
import regularTransactions from "./regular-transactions"
import rentalRecords from "./rental-records"
import savingsGoals from "./savings-goals"
import spendingAnlysis from "./spending-analysis"
import spendingGoals from "./spending-goals"
import standingOrders from "./standing-orders"
import sync from "./sync"
import tax from "./tax"
import transactionFiles from "./transaction-files"
import transactionSplits from "./transaction-splits"
import transactions from "./transactions"
import caasAccounts from "./caas/accounts"
import caasCategories from "./caas/categories"
import caasCounterparties from "./caas/counterparties"
import caasGeotags from "./caas/geotags"
import caasRegularTransactions from "./caas/regular-transactions"
import caasEnhancedTransactions from "./caas/enhanced-transactions"
import caasTransactions from "./caas/transactions"
import caasTransactionSplits from "./caas/transaction-splits"
import caasUsers from "./caas/users"
import unauthenticated from "./unauthenticated"
import usersAndConnections from "./users-and-connections"
import resellerCheck from "./reseller-check"
import categoriseTransactions from "./categorise-transactions"
import consentHistory from "./consent-history"
import standardFinancialStatements from "./standard-financial-statements"
import insights from "./insights"

export default ({config, request}: RequestsParams) => {
  return {
    ...accounts({config, request}),
    ...affordability({config, request}),
    ...authRequests({config, request}),
    ...beneficiaries({config, request}),
    ...categories({config, request}),
    ...notificationThresholds({config, request}),
    ...osip({config, request}),
    ...payees({config, request}),
    ...payments({config, request}),
    ...payLinks({config, request}),
    ...projects({config, request}),
    ...recurringPayments({config, request}),
    ...regularTransactions({config, request}),
    ...rentalRecords({config, request}),
    ...savingsGoals({config, request}),
    ...spendingAnlysis({config, request}),
    ...spendingGoals({config, request}),
    ...standingOrders({config, request}),
    ...sync({config, request}),
    ...tax({config, request}),
    ...transactionFiles({config, request}),
    ...transactionSplits({config, request}),
    ...transactions({config, request}),
    ...caasAccounts({config, request}),
    ...caasCategories({config, request}),
    ...caasCounterparties({config, request}),
    ...caasGeotags({config, request}),
    ...caasRegularTransactions({config, request}),
    ...caasEnhancedTransactions({config, request}),
    ...caasTransactions({config, request}),
    ...caasTransactionSplits({config, request}),
    ...caasUsers({config, request}),
    ...unauthenticated({config, request}),
    ...usersAndConnections({config, request}),
    ...resellerCheck({config, request}),
    ...categoriseTransactions({config, request}),
    ...consentHistory({config, request}),
    ...standardFinancialStatements({config, request}),
    ...insights({config, request}),
  }
}
