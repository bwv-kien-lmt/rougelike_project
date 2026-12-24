# Hướng dẫn chơi Keneji

Bản hướng dẫn cho Phase 1 trên máy tính. Xem [README](README.md) để biết cách mở game và tiến độ của từng phần.

## Chơi thử 1A

1. Chạy `npm ci` rồi `npm run dev` trong thư mục repo. Mở địa chỉ Vite in ra. Nếu sân đang tạm dừng, chọn **Tiếp tục**.
2. Rê chuột vào khoảng giữa hai đích đứng cạnh nhau. Từ vị trí đầu, nhấn `Space` khi đứng yên.
3. Chạm nhanh chuột trái ngay khi vệt lướt tắt và HUD hiện **Chạm trái để đập**. Tìm vòng tím của Dash Strike, thanh máu tụt và dấu choáng vàng trên hai đích. Đích đơn ở xa dùng để đối chiếu.

- Dùng `WASD` để di chuyển Keneji theo màn hình. Rê chuột trên mặt sân để xoay Keneji và di chuyển vòng ngắm xanh. Tọa độ XZ xuất hiện dưới sân.
- Nhấn `Space` để lướt theo hướng di chuyển. Khi đứng yên, Keneji lướt theo hướng nhìn. Vòng và vệt xanh ngọc báo đang lướt.
- HUD **Dash** có thanh hồi và thời gian cho từng lượt. Bạn bắt đầu với 2 lượt và có thể lướt cách nhau 0,5 giây. Mỗi lượt hồi sau 1,5 giây riêng. Nếu lướt ở giây 0 và 0,5 thì lượt đầu hồi ở giây 1,5, lượt sau ở giây 2.
- Chạm nhanh chuột trái để đánh. Vòng vàng sáng lên khi giữ đủ 180 ms báo tín hiệu chuẩn bị. Thả sau khi giữ sẽ kết thúc tín hiệu này. Chuột phải trên sân không mở menu trình duyệt.
- Chỉnh độ xoay, độ nghiêng và mức thu phóng trong bảng **Camera**. Nút **Đặt lại** trong bảng đưa camera về góc nhìn thử ban đầu.
- Nhấn `Esc` để tạm dừng. Sân cũng tự dừng khi bạn đổi tab hoặc chuyển cửa sổ. Trong lúc tạm dừng, đồng hồ hồi Dash đứng yên. Quay lại rồi nhấn `Esc` hoặc **Tiếp tục**. Nhả rồi bấm lại các nút đang giữ.
- Hai đích đứng cạnh nhau và một đích đứng xa hơn. Thanh xanh phía trên cho biết máu còn lại. Nhấn `R` hoặc **Đặt lại sân** để khôi phục cả ba, đưa Keneji về giữa sân và nạp đủ 2 lượt Dash.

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

## Trận thử Gai Nhãn · Phase 1B

Mở [`/?encounter=shooter`](http://localhost:5173/?encounter=shooter) trên máy chủ Vite. Sân tập 1A vẫn ở đường dẫn gốc `/`.

1. Quan sát mắt sáng, ba gai lưng bật lên và vệt vàng. Khi vệt chuyển đỏ, Gai Nhãn đã khóa hướng. Dùng `WASD` đi ngang hoặc `Space` Dash qua đường đạn. Đợi cả ba viên bay qua trước khi quay lại.
2. Núp sau khối chắn có vạch vàng. Tường cứng chặn đạn, mỗi viên qua được tường gây 6 sát thương nhẹ khi trúng Keneji ngoài lúc Dash.
3. Áp sát trong 2,4 giây hồi thế sau viên cuối. Chạm trái để đánh combo hoặc dùng Dash Strike để hủy lần ngắm kế tiếp. Xem HP và trạng thái ở bảng **Trận Gai Nhãn**. Dùng `R` để chơi lại và `Esc` để tạm dừng.

## Mjölnir trong trận chiến · Dự kiến cho 1B

Các thao tác dưới đây thuộc thiết kế 1B và chưa có trong sân tập 1A.

**Ném và thu búa.** Bấm chuột phải để ném tới con trỏ trong giới hạn tầm ném. Khi búa nằm đất, bạn có thể di chuyển, né và bấm chuột phải để thu. Búa luôn hướng về bạn nên hãy thử lướt ngang khi búa đang bay về. Nếu trúng cả hai chiều, quái chịu thêm nửa sát thương lượt đi. Hai thao tác này không tốn năng lượng.

Bãi điện tại điểm đáp gây choáng ngắn và làm chậm, kéo dài tối đa 3 giây kể từ lúc búa chạm đất. Bạn vẫn phải tự gọi búa về khi bãi điện đã tắt.

**Lao theo búa.** Khi cầm búa, giữ chuột trái để xoay búa, rê chuột chọn hướng rồi thả. Bạn đi chậm trong lúc xoay. Lướt né để hủy miễn phí. Mỗi cú lao tốn 35 năng lượng. Đòn nặng có thể ngắt lúc xoay, nhưng khi đã lao, bạn vẫn tới đích và giảm 70% sát thương nhận vào.

Ngắm sao cho quái nằm giữa đường lao hoặc giữa vùng đáp để gây đủ sát thương và choáng 1 giây. Rìa hai bên và vành ngoài chỉ gây nửa sát thương. Quái trong các vùng này đều nhiễm điện 2 giây. Một mục tiêu trúng nhiều vùng chỉ chịu đòn trực tiếp theo vùng mạnh nhất.

## Vượt ba đợt quái · Dự kiến cho 1B

1. **Húc Giáp.** Khi nó hạ đầu lấy đà, dùng Dash Strike để ngắt. Khi nó đã phóng tới, lướt ngang. Nấp sau vật cản yếu sẽ không cứu được bạn vì nó có thể phá xuyên qua. Đứng gần tường cứng rồi né đúng lúc để nó đâm tường và bị choáng.
2. **Gai Nhãn.** Đợi nó khóa hướng rồi đi ngang. Cả ba viên bay cùng hướng. Đừng quay lại đường đạn ngay sau viên đầu. Tận dụng khoảng nghỉ sau viên thứ ba để áp sát.
3. **Cả hai cùng xuất hiện.** Giữ một lượt né cho cú húc. Di chuyển ngang để tránh loạt đạn, dụ Húc Giáp vào tường rồi tranh thủ ném búa về phía Gai Nhãn. Đổi vị trí để đường thu búa xuyên qua cả hai.
