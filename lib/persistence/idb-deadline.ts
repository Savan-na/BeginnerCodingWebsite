/** Native commit can finish before its completion event is dispatched. Aborting
 * that already-finished transaction cannot enforce a deadline and must not
 * throw from a timer. Its queued complete/abort event still settles the caller. */
export function abortAtDeadline(transaction:IDBTransaction){try{transaction.abort();}catch(error){if(!(error instanceof DOMException)||error.name!=="InvalidStateError")throw error;}}
