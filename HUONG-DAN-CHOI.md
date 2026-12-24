# Hướng dẫn chơi Keneji

Bản hướng dẫn cho Phase 1 trên máy tính. Xem [README](README.md) để biết cách mở game và tiến độ của từng phần.

## Chơi thử 1A

1. Chạy `npm ci` rồi `npm run dev` trong thư mục repo. Mở địa chỉ Vite in ra. Nếu sân đang tạm dừng, chọn **Tiếp tục**.
2. Rê chuột vào khoảng giữa hai đích đứng cạnh nhau. Từ vị trí đầu, nhấn `Space` khi đứng yên.
3. Chạm nhanh chuột trái ngay khi vệt lướt tắt và HUD hiện **Chạm trái để đập**. Tìm vòng tím của Dash Strike, thanh máu tụt và dấu choáng vàng trên hai đích. Đích đơn ở xa dùng để đối chiếu.

- Dùng `WASD` để di chuyển Keneji theo màn hình. Rê chuột trên mặt sân để xoay Keneji và di chuyển vòng ngắm xanh. Tọa độ XZ xuất hiện dưới sân.
- Nhấn `Space` để lướt theo hướng di chuyển. Khi đứng yên, Keneji lướt theo hướng nhìn. Vòng và vệt xanh ngọc báo đang lướt.
- HUD **Dash** có thanh hồi và thời gian cho từng lượt. Bạn bắt đầu với 2 lượt và có thể lướt cách nhau 0,5 giây. Mỗi lượt hồi sau 1,5 giây riêng. Nếu lướt ở giây 0 và 0,5 thì lượt đầu hồi ở giây 1,5, lượt sau ở giây 2.
- Chạm nhanh chuột trái khi cầm búa để đánh. Giữ đủ 180 ms để xoay búa và chuẩn bị lao theo búa, xem phần bên dưới.
- Chỉnh độ xoay, độ nghiêng và mức thu phóng trong bảng **Camera**. Nút **Đặt lại** trong bảng đưa camera về góc nhìn thử ban đầu.
- Nhấn `Esc` để tạm dừng. Sân cũng tự dừng khi bạn đổi tab hoặc chuyển cửa sổ. Trong lúc tạm dừng, đồng hồ hồi Dash đứng yên. Quay lại rồi nhấn `Esc` hoặc **Tiếp tục**. Nhả rồi bấm lại các nút đang giữ.
- Hai đích đứng cạnh nhau và một đích đứng xa hơn. Thanh xanh phía trên cho biết máu còn lại. Nhấn `R` hoặc **Đặt lại sân** để khôi phục cả ba, đưa Keneji về giữa sân, nạp đủ 2 lượt Dash và 70 năng lượng.

Đích trúng đòn sẽ nháy sáng và mất máu. Dấu vàng xoay báo choáng. Đích cạn máu hồi đầy sau 2 giây khi sân đang chạy.

## Combo và Dash Strike

| Thao tác | Tác dụng |
| --- | --- |
| WASD | Di chuyển theo hướng màn hình. |
| Rê chuột | Ngắm vào vị trí trên mặt sân. |
| Chạm chuột trái | Đòn 1 quét ngang vùng cam, đòn 2 quét rộng ngược chiều trong vùng xanh, đòn 3 nhấc búa lên rồi bổ thẳng trong vùng đỏ. Chạm lần thứ tư để trở lại đòn đầu. |
| Space | Lướt né. Miễn sát thương suốt cú lướt. |
| Chạm chuột trái ngay sau khi lướt | Dash Strike đánh trong vòng tím và làm choáng đích 0,5 giây. Đòn này mạnh bằng đòn đầu combo. Lần bấm sau bắt đầu lại từ đòn 1. |

Bắt đầu nhấn trong vòng 0,25 giây kể từ lúc Dash kết thúc. Hãy nhả nút cũ rồi chạm lại nếu đã nhấn trong lúc lướt.

Thử nhấn `Space` khi vùng cam hoặc xanh vừa hiện để ngắt đòn 1 hoặc 2. Nếu đã bắt đầu đòn 3, đợi vùng đỏ tắt rồi nhấn lại. Nhấn quá sớm ở đòn 3 giữ nguyên số lượt Dash. Chạm từng lần theo nhịp vùng sáng để đánh trọn combo, vì sân chỉ nhớ tối đa một lần chạm trong lúc đang vung.

Đích tập đứng yên. Phế tích chỉ xuất hiện ngoài phần mặt sân di chuyển. Sân 1A dùng cấu hình Dash ban đầu. Hệ thống hỗ trợ tăng sức chứa lên 3 lượt hoặc rút ngắn khoảng cách giữa hai cú, với thời gian hồi của từng lượt vẫn là 1,5 giây khi có nâng cấp.

## Ném và thu Mjölnir · Chơi thử trên sân tập

1. Rê chuột lên mặt sân và bấm chuột phải để ném, tối đa 8 m tính từ Keneji. Nếu đang đánh cận chiến, đợi hết đòn rồi bấm phải. Búa đang bay đi sẽ giữ điểm đáp ban đầu.
2. Khi HUD báo **Bấm phải để thu búa**, bấm chuột phải lần nữa. Đi bộ hoặc nhấn `Space` theo hướng ngang trong lúc búa bay về để đổi quỹ đạo. Khi búa rời tay, bạn vẫn có thể đi và né. Muốn đánh hoặc giữ chuột trái để chuẩn bị, hãy đợi búa về tay rồi nhấn lại.
3. Thử ném xuyên qua một đích. Mỗi đích mất 30 máu ở lượt đi và 15 ở lượt về nếu nằm trên cả hai đường bay. Để thấy riêng hiệu ứng của bãi điện, đặt lại sân và từ giữa sân ném đến khoảng `X 0 · Z -2.3`. Hai đích gần nằm trong bãi và hiện dấu choáng mà không mất máu.

Bãi xanh choáng một lần lúc đáp trong 0,35 giây và làm chậm mục tiêu khi đứng trong vùng. Đích tập đứng yên nên chỉ thấy dấu choáng. Thu búa sớm vẫn giữ nguyên thời điểm bãi tắt, sau 3 giây mô phỏng tính từ lúc đáp. Khi bãi đã tắt, búa vẫn nằm chờ gọi về. Ném và thu không tốn năng lượng. Nhấn `R` để dọn bãi và đưa búa về tay.

## Lao theo búa · Chơi thử trên sân tập

**Lao theo búa.** Khi cầm búa, giữ chuột trái để xoay búa, rê chuột chọn hướng rồi thả trên mặt sân. Đường ngắm vàng và hai vòng đáp cho biết điểm tới, tối đa 8 m. Bạn đi chậm trong lúc xoay. Nhấn `Space` để hủy miễn phí. Đòn nặng có thể ngắt lúc xoay, nhưng khi đã lao, bạn vẫn tới đích và giảm 70% sát thương nhận vào. Trên sân tập chưa có quái đánh trả nên phần này sẽ thấy khi có Húc Giáp và Gai Nhãn.

**Năng lượng.** Thanh dưới chữ Mjölnir hiển thị 70/70. Mỗi cú lao trừ 35, nên bạn lao được hai lần rồi về 0. Dưới 35, thả chuột không lao và không mất điểm. Hủy bằng `Space` hoặc bị ngắt trước khi lao cũng không mất điểm. Đánh thường, Dash, Dash Strike, ném và thu vẫn dùng được khi hết năng lượng. Năng lượng không tự hồi trong phòng, hồi đầy khi sang phòng mới. Cả ba đợt quái của 1B là một phòng. Trên sân tập, nhấn `R` để nạp lại.

Ngắm sao cho quái nằm giữa đường lao hoặc giữa vùng đáp để gây đủ sát thương và choáng 1 giây. Rìa hai bên và vành ngoài chỉ gây nửa sát thương. Quái trong các vùng này đều nhiễm điện 2 giây, có vòng cam nhấp nháy quanh chân. Một mục tiêu trúng nhiều vùng chỉ chịu đòn trực tiếp theo vùng mạnh nhất.

Thử trên sân: đặt lại sân, giữ chuột trái, ngắm thẳng vào giữa hai đích gần rồi thả. Hai đích mất máu, hiện dấu choáng và vòng cam. Lao thêm lần nữa để thấy năng lượng về 0, rồi giữ và thả lần thứ ba để thấy Keneji không lao.

## Vượt ba đợt quái · Dự kiến cho 1B

1. **Húc Giáp.** Khi nó hạ đầu lấy đà, dùng Dash Strike để ngắt. Khi nó đã phóng tới, lướt ngang. Nấp sau vật cản yếu sẽ không cứu được bạn vì nó có thể phá xuyên qua. Đứng gần tường cứng rồi né đúng lúc để nó đâm tường và bị choáng.
2. **Gai Nhãn.** Đợi nó khóa hướng rồi đi ngang. Cả ba viên bay cùng hướng. Đừng quay lại đường đạn ngay sau viên đầu. Tận dụng khoảng nghỉ sau viên thứ ba để áp sát.
3. **Cả hai cùng xuất hiện.** Giữ một lượt né cho cú húc. Di chuyển ngang để tránh loạt đạn, dụ Húc Giáp vào tường rồi tranh thủ ném búa về phía Gai Nhãn. Đổi vị trí để đường thu búa xuyên qua cả hai.
