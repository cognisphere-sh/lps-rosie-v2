# Supplier side of orders

The job thread creates orders (`job-requests` → [orders](../../job-requests/artifacts/orders.md)),
tells the supplier and handles their replies.

## New order handed over

Read the order and its rows. An order belongs to one job
(`orders.job_request_id`) and one supplier; a job can have one open order per
supplier. The order already shows in the supplier's portal
Orders tab; that is all the committed request authorizes. A separate email or
customer message needs its own approval. Never create, answer or submit an AR
to back up an order.

## Supplier confirms or updates an order

`order_updated` / `order_status_updated` / `order_status_saved` events land
on the order's job thread. Re-read the order and lines. Portal confirmations are already saved; do
not record them again. The supplier's notes are saved as the order's and each
row's `note_from_supplier`. For a confirmation given in chat or email, record it
with `confirm_order(...)` ([job-side orders](../../job-requests/artifacts/orders.md#supplier-confirms)) once the scope
is clear. Post the actual status in the job's chat. Don't message the
supplier about a portal confirmation, Order Ready, Completed or saved line statuses (no
thanks or acknowledgement). Pickup vs delivery and
the target date are the job's (Chris's choice); a supplier event doesn't
change them. A supplier who acknowledges in the portal is told to message LPS
in the chat if anything changes, so treat such a message as a change request. Never infer
customer acceptance from a supplier event.

## An order changes

Don't message the supplier about an order change; the saved order and its
change log show in their portal. Message them about one only when Chris asks
(`--portal` for a partner; otherwise approved email, [email](email.md)).

1. Re-read the order and the changed fields.
2. A material change (plant, size, quantity, price, pickup/delivery, target
   date) gets a bullet in `orders.change_log`; a contact or address change
   updates its field in `orders.additional_details`; events (status,
   acknowledgement, messages) get neither
   ([format](../../job-requests/artifacts/orders.md#additional-details-and-change-log)).
3. Post the change (before → after) in the job's chat.
