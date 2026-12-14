/** Exact Petstore API response bodies, as observed on 2026-12-13. */
export const apiMessages = {
  petNotFound: { code: 1, type: 'error', message: 'Pet not found' },
  orderNotFound: { code: 1, type: 'error', message: 'Order not found' },
  orderNotFoundOnDelete: { code: 404, type: 'unknown', message: 'Order Not Found' },
  /** Body of a successful DELETE of a pet or an order. */
  deleted: (id: number) => ({ code: 200, type: 'unknown', message: String(id) }),
} as const;

/** Known server bugs, used as 'issue' annotations on tests marked with test.fail(). */
export const knownIssues = {
  malformedJson:
    'Server bug: malformed JSON body returns 500 "something bad happened" instead of a 4xx client error (spec: 405 Invalid input)',
  wrongIdType:
    'Server bug: non-numeric pet id ("abc") returns 500 "something bad happened" instead of a 4xx client error (spec: 405 Invalid input)',
  missingRequired:
    'Server bug: pet without required name and photoUrls is accepted with 200 and created, instead of a 4xx client error (spec: 405 Invalid input)',
} as const;
