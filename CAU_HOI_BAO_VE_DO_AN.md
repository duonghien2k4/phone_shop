# Câu hỏi thực tế khi bảo vệ đồ án và câu trả lời ngắn

## 1. Luồng mua hàng của khách chạy như thế nào?

**Trả lời:** Khách đăng nhập, chọn sản phẩm vào giỏ, điền địa chỉ và chọn thanh toán. Backend kiểm tra giỏ hàng, giữ kho, tính lại tiền, tạo đơn rồi mới xóa những món đã mua khỏi giỏ.  
**Minh chứng:** [checkout/page.tsx, dòng 103](./my-web/frontend/src/app/checkout/page.tsx#L103), [checkout/page.tsx, dòng 264](./my-web/frontend/src/app/checkout/page.tsx#L264), [orders.service.ts, dòng 339](./my-web/backend/src/modules/orders/orders.service.ts#L339), [orders.service.ts, dòng 514](./my-web/backend/src/modules/orders/orders.service.ts#L514), [orders.service.ts, dòng 568](./my-web/backend/src/modules/orders/orders.service.ts#L568)

## 2. Khách bấm nút “Thanh toán” hai lần thì có tạo hai đơn không?

**Trả lời:** Không. Khi gửi lần đầu, hệ thống tạo một mã riêng cho lần thanh toán đó. Hai lần gửi cùng mã sẽ trả lại chính đơn đã tạo, còn cùng mã nhưng dữ liệu đổi thì hệ thống từ chối. Nút đặt hàng cũng bị khóa trong lúc đang gửi.  
**Minh chứng:** [checkout/page.tsx, dòng 203](./my-web/frontend/src/app/checkout/page.tsx#L203), [checkout/page.tsx, dòng 648](./my-web/frontend/src/app/checkout/page.tsx#L648), [orders.service.ts, dòng 352](./my-web/backend/src/modules/orders/orders.service.ts#L352), [orders.controller.ts, dòng 37](./my-web/backend/src/modules/orders/orders.controller.ts#L37)

## 3. Hai người cùng đặt một sản phẩm cuối cùng thì ai được mua?

**Trả lời:** Người tạo giao dịch đặt hàng trước và cập nhật được số giữ kho trước sẽ được mua. Người sau cập nhật kho không đủ điều kiện thì bị báo hết hàng; số kho không bị trừ âm.  
**Minh chứng:** [orders.service.ts, dòng 402](./my-web/backend/src/modules/orders/orders.service.ts#L402), [orders.service.spec.ts, dòng 344](./my-web/backend/src/modules/orders/orders.service.spec.ts#L344)

## 4. “Số giữ kho” khác “tồn kho” như thế nào?

**Trả lời:** Khi đặt hàng, hệ thống tăng số `reserved` để giữ máy cho đơn đang chờ. Khi admin xác nhận giao hàng, số kho vật lý mới giảm và giải phóng phần giữ. Khi hủy đơn, chỉ giải phóng phần giữ; kho vật lý chỉ cộng lại nếu đơn đã từng trừ kho.  
**Minh chứng:** [orders.service.ts, dòng 402](./my-web/backend/src/modules/orders/orders.service.ts#L402), [admin.service.ts, dòng 818](./my-web/backend/src/modules/admin/admin.service.ts#L818), [admin.service.ts, dòng 860](./my-web/backend/src/modules/admin/admin.service.ts#L860), [admin.service.ts, dòng 885](./my-web/backend/src/modules/admin/admin.service.ts#L885)

## 5. Trong giỏ hàng còn 3 sản phẩm, nhưng lúc thanh toán chỉ còn 1, xử lý thế nào?

**Trả lời:** Backend không tin số lượng hiển thị ở trình duyệt. Nó đọc lại giỏ hàng và kiểm tra số kho còn dùng được theo công thức: kho thực tế trừ phần đang giữ. Nếu không đủ, đơn không được tạo.  
**Minh chứng:** [orders.service.ts, dòng 373](./my-web/backend/src/modules/orders/orders.service.ts#L373), [orders.service.ts, dòng 402](./my-web/backend/src/modules/orders/orders.service.ts#L402), [cart.service.ts, dòng 82](./my-web/backend/src/modules/cart/cart.service.ts#L82)

## 6. Khách đổi số lượng trong giỏ khi một người khác đang giữ sản phẩm thì sao?

**Trả lời:** Hệ thống kiểm tra số kho còn dùng được, không tính phần đang giữ của đơn khác. Nếu số lượng yêu cầu vượt phần còn lại thì từ chối thêm vào giỏ.  
**Minh chứng:** [cart.service.ts, dòng 82](./my-web/backend/src/modules/cart/cart.service.ts#L82), [cart.service.ts, dòng 142](./my-web/backend/src/modules/cart/cart.service.ts#L142)

## 7. Khách thanh toán một nửa giỏ hàng thì phần còn lại có bị xóa không?

**Trả lời:** Không. Backend chỉ xóa các sản phẩm thuộc danh sách khách đã chọn thanh toán; món chưa chọn vẫn còn trong giỏ.  
**Minh chứng:** [orders.service.ts, dòng 382](./my-web/backend/src/modules/orders/orders.service.ts#L382), [orders.service.ts, dòng 568](./my-web/backend/src/modules/orders/orders.service.ts#L568)

## 8. Giá sản phẩm ở frontend bị đổi hoặc sai thì đơn tính theo đâu?

**Trả lời:** Đơn được tính lại từ giá sản phẩm lấy trong backend khi tạo đơn, rồi lưu thành tiền của từng món vào đơn. Vì vậy khách không được tự gửi giá tùy ý.  
**Minh chứng:** [orders.service.ts, dòng 426](./my-web/backend/src/modules/orders/orders.service.ts#L426), [orders.service.ts, dòng 514](./my-web/backend/src/modules/orders/orders.service.ts#L514)

## 9. Voucher có thể bị nhập sai hoặc hết hạn không?

**Trả lời:** Backend kiểm tra mã tồn tại, còn hoạt động, trong thời gian sử dụng, chưa hết lượt, đạt giá trị tối thiểu và chưa dùng của tài khoản. Rồi mới tính lại mức giảm và kiểm tra mức giảm gửi từ frontend có khớp không.  
**Minh chứng:** [orders.service.ts, dòng 435](./my-web/backend/src/modules/orders/orders.service.ts#L435), [orders.service.ts, dòng 468](./my-web/backend/src/modules/orders/orders.service.ts#L468), [orders.service.ts, dòng 495](./my-web/backend/src/modules/orders/orders.service.ts#L495)

## 10. Hai người cùng dùng một voucher giới hạn lượt sử dụng thì sao?

**Trả lời:** Phần tạo đơn kiểm tra `usedCount` và tăng số lượt trong cùng một giao dịch cơ sở dữ liệu, nên luồng bình thường không vượt lượt hợp lệ. Tuy nhiên với lưu lượng cực cao, chương trình chưa có khóa riêng trên voucher để giải quyết mọi trường hợp tranh chấp đồng thời.  
**Minh chứng:** [orders.service.ts, dòng 435](./my-web/backend/src/modules/orders/orders.service.ts#L435), [orders.service.ts, dòng 487](./my-web/backend/src/modules/orders/orders.service.ts#L487)

## 11. Một người dùng voucher hai lần thì sao?

**Trả lời:** Hệ thống lưu thông tin người đã dùng voucher. Nếu lần trước đã ghi nhận `usedAt`, lần sau tạo đơn sẽ bị từ chối.  
**Minh chứng:** [orders.service.ts, dòng 468](./my-web/backend/src/modules/orders/orders.service.ts#L468)

## 12. Khách chọn COD thì đơn có trạng thái thanh toán nào?

**Trả lời:** Đơn được tạo ở trạng thái chờ xử lý, trạng thái thanh toán là chờ thanh toán. Kho được giữ lại, và tiền mới được ghi nhận là đã thanh toán khi đơn/offline được xử lý hoặc thanh toán thành công từ cổng thanh toán.  
**Minh chứng:** [orders.service.ts, dòng 514](./my-web/backend/src/modules/orders/orders.service.ts#L514)

## 13. Khách bấm thanh toán VietQR nhưng chưa chuyển tiền, hệ thống có hiểu là đã thanh toán không?

**Trả lời:** Không. Chỉ chế độ mô phỏng VietQR khi backend bật tùy chọn mô phỏng mới đánh dấu `PAID`. Trong hoạt động thực tế, trạng thái bắt đầu là `PENDING` và cần xác nhận thanh toán.  
**Minh chứng:** [checkout/page.tsx, dòng 188](./my-web/frontend/src/app/checkout/page.tsx#L188), [orders.service.ts, dòng 500](./my-web/backend/src/modules/orders/orders.service.ts#L500), [orders.service.ts, dòng 529](./my-web/backend/src/modules/orders/orders.service.ts#L529)

## 14. Khách chọn đặt cọc 5% thì hệ thống có tính đúng số tiền không?

**Trả lời:** Frontend tính số tiền cọc và gửi kèm `paymentAmount`. Backend lưu đơn ở trạng thái chờ thanh toán khi cổng không xác nhận thanh toán đầy đủ; đây là phiếu giữ máy, không tự coi 5% là đã thanh toán toàn bộ đơn.  
**Minh chứng:** [checkout/page.tsx, dòng 180](./my-web/frontend/src/app/checkout/page.tsx#L180), [orders.service.ts, dòng 500](./my-web/backend/src/modules/orders/orders.service.ts#L500)

## 15. Khách thanh toán bằng Stripe, nhưng trang web bị tắt ngay sau khi chuyển tiền?

**Trả lời:** Stripe sẽ gửi thông báo webhook trở lại server. Webhook kiểm tra chữ ký Stripe, sau đó cập nhật trạng thái thanh toán và đơn thành đã thanh toán dù khách không ở lại trang.  
**Minh chứng:** [orders.service.ts, dòng 146](./my-web/backend/src/modules/orders/orders.service.ts#L146), [orders.service.ts, dòng 158](./my-web/backend/src/modules/orders/orders.service.ts#L158)

## 16. Stripe thanh toán thành công nhưng webhook đến chậm thì khách có thấy sai đơn không?

**Trả lời:** Trước khi webhook đến, đơn vẫn có thể ở trạng thái chờ thanh toán. Trang thành công cũng không tự sửa trạng thái trong database; trạng thái chính thức chỉ được cập nhật khi webhook xác nhận `checkout.session.completed`.  
**Minh chứng:** [orders.service.ts, dòng 112](./my-web/backend/src/modules/orders/orders.service.ts#L112), [orders.service.ts, dòng 158](./my-web/backend/src/modules/orders/orders.service.ts#L158)

## 17. Khách thanh toán Stripe rồi bấm xác nhận/đi tạo checkout lần nữa thì sao?

**Trả lời:** Backend kiểm tra đơn đã `PAID` và sẽ chặn tạo phiên thanh toán mới cho đơn đó. Lỗi webhook trùng hoặc gửi lại nhiều lần chủ yếu cập nhật lại trạng thái như cũ, không tạo đơn mới.  
**Minh chứng:** [orders.service.ts, dòng 87](./my-web/backend/src/modules/orders/orders.service.ts#L87), [orders.service.ts, dòng 158](./my-web/backend/src/modules/orders/orders.service.ts#L158)

## 18. Khách không thanh toán Stripe và phiên thanh toán hết hạn thì kho được trả lại tự động không?

**Trả lời:** Hiện webhook hết phiên chỉ đổi trạng thái thanh toán sang `FAILED`; nó chưa tự chạy giải phóng kho. Hàng vẫn ở trạng thái giữ cho đến khi nhân viên hủy đơn hoặc có một tác vụ tự động hủy đơn được bổ sung sau này.  
**Minh chứng:** [orders.service.ts, dòng 178](./my-web/backend/src/modules/orders/orders.service.ts#L178), [admin.service.ts, dòng 860](./my-web/backend/src/modules/admin/admin.service.ts#L860)

## 19. Admin xác nhận đơn thì kho thay đổi thế nào?

**Trả lời:** Khi đơn chuyển sang xác nhận, giao hàng hoặc đã giao, hệ thống trừ kho vật lý và đồng thời bỏ phần số lượng đang giữ. Hai phép trừ cùng nằm trong giao dịch để tránh lưu nửa đơn.  
**Minh chứng:** [admin.service.ts, dòng 818](./my-web/backend/src/modules/admin/admin.service.ts#L818), [admin.service.ts, dòng 840](./my-web/backend/src/modules/admin/admin.service.ts#L840)

## 20. Admin hủy đơn đã xác nhận thì kho có được cộng lại không?

**Trả lời:** Có hai trường hợp: nếu đơn chỉ mới giữ kho thì bỏ phần giữ. Nếu đơn đã xác nhận và đã trừ kho vật lý thì hủy sẽ cộng lại số lượng đã bán. Hệ thống ghi lại trạng thái phân bổ kho để không cộng trùng.  
**Minh chứng:** [admin.service.ts, dòng 860](./my-web/backend/src/modules/admin/admin.service.ts#L860), [admin.service.ts, dòng 885](./my-web/backend/src/modules/admin/admin.service.ts#L885)

## 21. Hủy đơn hoàn tiền có khác hủy đơn thường không?

**Trả lời:** Cả hai đều thuộc nhóm trạng thái cần giải phóng/hoàn kho. Với đơn đã trừ kho, hệ thống cộng lại hàng; trạng thái phân bổ được chuyển thành đã trả kho.  
**Minh chứng:** [admin.service.ts, dòng 818](./my-web/backend/src/modules/admin/admin.service.ts#L818), [admin.service.ts, dòng 885](./my-web/backend/src/modules/admin/admin.service.ts#L885)

## 22. Đơn hủy rồi admin cố chuyển sang giao hàng thì sao?

**Trả lời:** Backend kiểm tra trạng thái phân bổ kho là `RELEASED`. Nếu đã hủy và giải phóng kho rồi, đơn không được chuyển lại sang xác nhận/giao hàng.  
**Minh chứng:** [admin.service.ts, dòng 821](./my-web/backend/src/modules/admin/admin.service.ts#L821)

## 23. Khách đặt số lượng âm hoặc số 0 thì sao?

**Trả lời:** Backend kiểm tra số lượng của giỏ phải lớn hơn 0. Khi cập nhật giỏ, số lượng nhỏ hơn 1 sẽ bị từ chối thay vì tạo đơn âm.  
**Minh chứng:** [cart.service.ts, dòng 65](./my-web/backend/src/modules/cart/cart.service.ts#L65), [cart.service.ts, dòng 76](./my-web/backend/src/modules/cart/cart.service.ts#L76)

## 24. Khách điền sai số điện thoại thì đơn có được tạo không?

**Trả lời:** Frontend kiểm tra tên, số điện thoại 10 chữ số và địa chỉ khi giao tận nhà trước khi gửi yêu cầu. Backend cũng có DTO dữ liệu đơn để nhận và kiểm tra cấu trúc dữ liệu trước khi tạo đơn.  
**Minh chứng:** [checkout/page.tsx, dòng 264](./my-web/frontend/src/app/checkout/page.tsx#L264), [create-order.dto.ts, dòng 46](./my-web/backend/src/modules/orders/dto/create-order.dto.ts#L46)

## 25. Chọn nhận tại cửa hàng thì địa chỉ có được lưu đúng không?

**Trả lời:** Khi chọn nhận tại cửa hàng, hệ thống lưu tên cửa hàng làm địa chỉ nhận, kèm thời gian hẹn trong thông tin giao hàng.  
**Minh chứng:** [checkout/page.tsx, dòng 114](./my-web/frontend/src/app/checkout/page.tsx#L114), [checkout/page.tsx, dòng 174](./my-web/frontend/src/app/checkout/page.tsx#L174)

## 26. Khi tạo đơn gặp lỗi giữa chừng, đã trừ voucher hoặc giữ kho rồi thì sao?

**Trả lời:** Các bước giữ kho, tính voucher, tạo đơn và xóa giỏ được đặt trong một giao dịch. Nếu một bước bị lỗi, thay đổi trong giao dịch được rollback; không giữ lại một nửa dữ liệu.  
**Minh chứng:** [orders.service.ts, dòng 351](./my-web/backend/src/modules/orders/orders.service.ts#L351), [orders.service.ts, dòng 402](./my-web/backend/src/modules/orders/orders.service.ts#L402), [orders.service.ts, dòng 514](./my-web/backend/src/modules/orders/orders.service.ts#L514)

## 27. Nhóm có kiểm thử các tình huống này không?

**Trả lời:** Có. Nhóm đã viết test cho thanh toán trùng mã, dùng mã trùng cho yêu cầu khác, hai người tranh kho, giữ kho cho đơn chờ và hủy/xác nhận đơn.  
**Minh chứng:** [orders.service.spec.ts, dòng 8](./my-web/backend/src/modules/orders/orders.service.spec.ts#L8), [orders.service.spec.ts, dòng 80](./my-web/backend/src/modules/orders/orders.service.spec.ts#L80), [orders.service.spec.ts, dòng 122](./my-web/backend/src/modules/orders/orders.service.spec.ts#L122), [admin.service.spec.ts, dòng 231](./my-web/backend/src/modules/admin/admin.service.spec.ts#L231)
