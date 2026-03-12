/**
 * RequestMoneyModal uchun API: танланган ишлар учун пул сўраш.
 * Modal ochilganda GET /works/boards/orders/selections/requests?ids=... орқали маълумот олиш.
 */
export {
  requestMoneyForSelectedWorks,
  getSelectionsRequests,
  type SelectionRequestItem,
} from "../../../../api/boardApi";
