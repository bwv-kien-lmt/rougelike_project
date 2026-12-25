# Hướng dẫn chơi Keneji

**Bản thử Phase 2A chưa tự lưu.** Tải lại trang hoặc đóng game sẽ kết thúc lượt hiện tại. [Kế hoạch chơi đơn ngoại tuyến](SAVE-DESIGN.md) dự kiến giữ nguyên liệu và cấp nâng cấp đã mua khi các tính năng này ra mắt.

Hướng dẫn này dành cho bản chơi trên máy tính. Xem [README](README.md) để biết cách mở game và tiến độ của từng phần.

| Chế độ | Địa chỉ khi chạy `npm run dev` |
| --- | --- |
| Sân tập 1A | `http://localhost:5173/` |
| Trận thử Húc Giáp | `http://localhost:5173/?encounter=charger` |
| Trận thử Gai Nhãn | `http://localhost:5173/?encounter=shooter` |
| Võ đài 1B, ba đợt | `http://localhost:5173/?encounter=arena` |
| Varkha, Mẫu Chúa Khe Nứt | `http://localhost:5173/?encounter=boss` |
| Hành trình 2A | `http://localhost:5173/?encounter=run` |

Bảng **Chế độ** bên phải trang có liên kết tới cả sáu chế độ.

## Hành trình 2A · Qua hai phòng

1. Chọn **Hành trình 2A** rồi chọn **Bắt đầu phòng 1**. Tại **Trạm tiền tiêu**, Keneji có 100/100 HP, 70/70 năng lượng và hai lượt Dash. Né ngang khi quái khóa hướng, nấp sau tường cứng để tránh đạn và dụ Húc Giáp húc vào tường.
2. Hạ cả hai quái và chờ đạn bay hết để mở cổng. Bấm thẻ hoặc lòng cổng, dùng `1` / `2`, hoặc dùng `Tab` tới thẻ rồi nhấn `Enter` hay `Space`. Các thẻ vẫn dùng được khi cổng nằm ngoài khung camera.
3. Đọc đội hình mới ở **Khu phong tỏa** rồi chọn **Bắt đầu phòng 2**. Cả hai cổng nạp đủ 70 năng lượng, trả búa về tay và hồi đủ lượt Dash. Thưởng vừa chọn hiện trên thanh phòng cho đến hết lượt.
4. Dọn phòng 2 để thắng. Keneji gục ở phòng nào thì lượt kết thúc ở phòng đó. Màn kết quả ghi phòng đã tới, HP và thưởng.

| Cổng | Hiệu lực trong lượt | Đội hình phòng 2 |
| --- | --- | --- |
| `1` · **Sinh lực** | +25 HP hiện tại và +25 HP tối đa. Ví dụ, 48/100 thành 73/125. | 2 Húc Giáp · 1 Gai Nhãn |
| `2` · **Bước sấm** | Thêm một lượt Dash, tổng cộng ba. HP giữ nguyên khi vào phòng. | 1 Húc Giáp · 2 Gai Nhãn |

HUD dưới sân theo dõi máu hiện tại/tối đa, thời gian hồi từng lượt Dash và năng lượng. Mỗi cú lao theo búa tốn 35 năng lượng. Năng lượng nạp lại khi vào phòng mới. Trong trận, nhấn `Esc` hoặc **Tạm dừng** để dừng. Đổi tab hay mất tiêu điểm cũng dừng trận. Khi quay lại, nhấn `Esc` hoặc **Tiếp tục**. Tại màn giới thiệu, chọn cổng và màn kết quả, trận chờ thao tác tương ứng.

Nhấn `R`, **Lượt mới** hoặc **Chơi lại từ đầu** ở màn kết quả để quay về màn giới thiệu phòng 1 ngay trên trang, với 100/100 HP, 70 năng lượng, hai Dash và lựa chọn thưởng mới. Tải lại trang cũng mở một lượt mới.

Để thử chọn cổng bằng bàn phím, thả Space đã giữ từ trong trận rồi dùng một lần nhấn mới trên thẻ đang có tiêu điểm. Khi xoay camera ở màn chọn, ánh sáng và con trỏ tay theo lòng cổng nhìn thấy tại vị trí chuột. [Ảnh màn chọn và kết quả hai nhánh](docs/kiem-tra-42/README.md#ảnh-từ-bản-đóng-gói)

## Trận Varkha, Mẫu Chúa Khe Nứt

Chọn **Varkha · Trận trùm** rồi nhấn **Bắt đầu** để vào Giao lộ Khe Nứt. Keneji vào sân với 100 HP, 70 năng lượng và hai lượt Dash. Thanh phía trên sân hiện tên, đòn đang ra, HP và pha của Varkha. Vạch giữa thanh đánh dấu mốc vỡ giáp ở 825/1.650 HP. Máu Keneji nằm ở ô **Máu Keneji** dưới sân. Ô **Báo đòn** chuyển vàng khi Varkha lấy đà húc còn ngắt được và đỏ khi hướng húc đã khóa, vết nứt, sóng chấn động hoặc vòng nổ trễ sắp tới.

| Dấu hiệu | Cách xử lý |
| --- | --- |
| Dải mũi tên húc xanh, viền đứt nét | Varkha đang lấy đà. Ngắt bằng Dash Strike, vùng mạnh của cú lao hoặc lần chạm đầu vào bãi điện mới. Sau khi dải chuyển đỏ, hướng đã khóa và nó tiếp tục tấn công khi trúng đòn choáng. |
| Dải húc đỏ | Chạy sang một bên vệt hoặc Dash qua. Ở pha 2, rời vòng cam ở điểm Varkha dừng trước khi vòng trong co hết. Cú nổ tính sát thương riêng. |
| Các vòng nứt tím | Tiếp tục chạy ngang qua từng dấu. Tâm mỗi vòng cố định ngay khi xuất hiện. Pha 2 có bốn vòng ra nhanh hơn. |
| Vòng bổ và vành sóng vàng | Đứng ngoài vành ngoài, hoặc đợi vòng bổ ở tâm tắt rồi Dash xuyên mép sóng đang lan. Khi vệt tắt và lõi xanh lộ ra, áp sát đánh combo. |

- Varkha ép hai lưỡi hái về trước khi húc, gõ từng bên theo các vòng nứt và giương cả hai trước cú bổ. Dùng viền vùng báo để chọn hướng né. Vạch vàng mảnh quanh giao lộ đánh dấu mép sân. Phế tích và khe nứt xanh nằm ngoài vạch. Cảnh rìa có thể hạ xuống khi xoay hoặc hạ camera để giữ rõ Keneji và vùng báo.
- Lõi hồng lộ ra khi giáp vỡ ở pha 2. Phản công khi lõi chuyển xanh sau sóng. Giáp giảm sát thương búa bay, còn lõi mở nhận thêm sát thương từ cả búa bay lẫn đánh thường. Varkha nhận tối đa hai lần sát thương búa bay liên tiếp, đủ cho cả lượt đi và về, rồi hồi một lần mỗi 0,32 giây mô phỏng. Ném và thu vẫn thực hiện được khi đã hết hạn mức, nhưng lần chạm dư không trừ máu. Trận mới bắt đầu với đủ hai lần.
- Bãi điện có một lần tác động trên mỗi mục tiêu và có thể làm chậm Varkha khi áp sát. Bãi chạm đúng lúc hướng húc đã khóa sẽ không gây choáng. Cú lao trúng vẫn gây nhiễm điện.
- Hai cú lao tiêu hết 70 năng lượng. Năng lượng giữ nguyên khi vỡ giáp. Hãy dùng đánh thường, Dash, Dash Strike, ném và thu trong phần còn lại của trận. Nếu HUD nhắc **Rê chuột lên sân để chọn điểm đáp**, rê chuột vào mặt sân và cách vị trí Keneji rồi mới thả. Nếu HUD báo **Vật cản chặn đường lao · Đổi hướng**, hãy đổi hướng ngắm. Thả lúc vòng đáp ẩn giữ nguyên năng lượng.
- Dùng `Esc` hoặc **Tạm dừng** để dừng và tiếp tục. Nhấn `R` hoặc **Đặt lại sân** để dựng lại trận và về màn **Bắt đầu**. Nút **Tái đấu** ở màn thắng hoặc thua đặt lại toàn bộ và vào đánh ngay.
- Khi vòng nứt cuối hết, ô **Báo đòn** xóa cảnh báo vết nứt. Ở pha 2, vẫn rời vòng nổ trễ màu cam sau cú húc. Bật **Giảm chuyển động** trong hệ điều hành để dừng xoay lõi, sao choáng và cổng. Hoạt ảnh mở giáp và vùng báo vẫn thể hiện diễn biến trận.
- Nếu trận Varkha giật, mở `?encounter=boss&bong=nhe` để giảm độ phân giải bóng xuống 1024. Bỏ `&bong=nhe` để trở lại bóng 2048.

## Chơi thử 1A

1. Chạy `npm ci` rồi `npm run dev` trong thư mục repo. Mở địa chỉ Vite in ra. Nếu sân đang tạm dừng, chọn **Tiếp tục**.
2. Rê chuột vào khoảng giữa hai đích đứng cạnh nhau. Từ vị trí đầu, nhấn `Space` khi đứng yên.
3. Chạm nhanh chuột trái ngay khi vệt lướt tắt và HUD hiện **Chạm trái để đập**. Tìm vòng tím của Dash Strike, thanh máu tụt và dấu choáng vàng trên hai đích. Đích đơn ở xa dùng để đối chiếu.

- Dùng `WASD` để di chuyển Keneji theo màn hình. Rê chuột trên mặt sân để xoay Keneji và di chuyển vòng ngắm xanh. Tọa độ XZ xuất hiện dưới sân.
- Nhấn `Space` để lướt theo hướng di chuyển. Khi đứng yên, Keneji lướt theo hướng nhìn. Vòng và vệt xanh ngọc báo đang lướt.
- HUD **Dash** có thanh hồi và thời gian cho từng lượt. Bạn bắt đầu với 2 lượt và có thể lướt cách nhau 0,5 giây. Mỗi lượt hồi sau 1,5 giây riêng. Nếu lướt ở giây 0 và 0,5 thì lượt đầu hồi ở giây 1,5, lượt sau ở giây 2.
- Chạm nhanh chuột trái khi cầm búa để đánh. Giữ đủ 180 ms để xoay búa và chuẩn bị lao theo búa, xem phần bên dưới.
- HUD dưới sân hiện **Máu Keneji**, số lượt **Dash**, năng lượng **Mjölnir** và **Báo đòn**. Khi bị thương, giáp Keneji sáng đỏ và ô máu hiện lượng HP vừa mất. Ô báo đòn hiện vàng khi quái chuẩn bị và đỏ khi quái khóa hướng hoặc tấn công. Hãy xem vệt trên sân để biết hướng né.
- Chỉnh độ xoay, độ nghiêng và mức thu phóng trong bảng **Camera**. Nút **Đặt lại** đưa camera về góc nhìn toàn sân mặc định. Bật **Giảm chuyển động** trong hệ điều hành để bớt vệt búa, vệt lướt và bụi.
- Nhấn `Esc` để tạm dừng. Sân cũng tự dừng khi bạn đổi tab hoặc chuyển cửa sổ. Trong lúc tạm dừng, đồng hồ hồi Dash đứng yên. Quay lại rồi nhấn `Esc` hoặc **Tiếp tục**. Nhả rồi bấm lại các nút đang giữ.
- Hai đích đứng cạnh nhau và một đích đứng xa hơn. Thanh xanh phía trên cho biết máu còn lại. Nhấn `R` hoặc **Đặt lại sân** để khôi phục cả ba, đưa Keneji về giữa sân, nạp đủ 2 lượt Dash và 70 năng lượng.

Tia cam và bụi báo đòn bổ trúng. Tia và vòng tím tại đích báo Dash Strike trúng. Các dấu vàng trên đầu báo choáng. Viền xanh quanh chân báo nhiễm điện. Đích cạn máu hồi đầy sau 2 giây khi sân đang chạy.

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

1. Rê chuột lên mặt sân và bấm chuột phải để ném, tối đa 8 m tính từ Keneji. Tường và trụ bê tông chặn lượt ném, búa đáp ngay tại tường. Lượt bay về đi xuyên vật cản. Nếu đang đánh cận chiến, đợi hết đòn rồi bấm phải. Búa đang bay đi sẽ giữ điểm đáp ban đầu.
2. Khi HUD báo **Bấm phải để thu búa**, bấm chuột phải lần nữa. Đi bộ hoặc nhấn `Space` theo hướng ngang trong lúc búa bay về để đổi quỹ đạo. Khi búa rời tay, bạn vẫn có thể đi và né. Muốn đánh hoặc giữ chuột trái để chuẩn bị, hãy đợi búa về tay rồi nhấn lại.
3. Thử ném xuyên qua một đích. Mỗi chiều bay tính tối đa một lần trên mỗi đích, trừ 28 HP ở lượt đi và 14 HP ở lượt về. Để thấy riêng hiệu ứng của bãi điện, đặt lại sân và từ giữa sân ném đến khoảng `X 0 · Z -2.3`. Hai đích gần nằm trong bãi và hiện dấu choáng mà không mất máu.
4. Thu búa ngay rồi ném sang một bên khi bãi xanh còn sáng. Bãi đầu vẫn nằm ở điểm cũ cho tới khi đủ 3 giây mô phỏng. Nếu búa đã đáp lần hai trước khi bãi tắt, búa vẫn nằm chờ thu về. Hãy thu rồi ném lại để lần đáp kế tiếp tạo bãi mới.

Lần đầu mỗi mục tiêu chạm một bãi sẽ bị choáng 0,35 giây, dù đứng sẵn lúc búa đáp hay đi vào sau. Giảm tốc chỉ kéo dài đến lần đầu rời bãi hoặc lúc bãi tắt. Nếu mục tiêu quay lại cùng bãi, nó tiếp tục di chuyển bình thường. Bãi mới có thể làm choáng và làm chậm mục tiêu đó lần nữa. Đích tập đứng yên nên chỉ thấy dấu choáng. Bãi điện không trừ máu hay gây nhiễm điện như chiêu lao chuột trái. Ném và thu không tốn năng lượng. Tạm dừng cũng dừng đồng hồ của bãi. Nhấn `R` để dọn bãi và đưa búa về tay.

## Trận thử Húc Giáp

1. Mở trận Húc Giáp bằng liên kết bên dưới hoặc thêm `?encounter=charger` vào địa chỉ Vite, rồi chọn **Bắt đầu**. Keneji bắt đầu với 100 HP và Húc Giáp có 120 HP. [Mở trận Húc Giáp](http://localhost:5173/?encounter=charger)
2. Đứng gần giữa sân để nhìn thấy vệt vàng xoay theo bạn. Khi vệt chuyển đỏ, hướng đã khóa. Dùng `WASD` hoặc `Space` để né sang bên. Nếu rào gỗ và tường bê tông nằm trên đường húc, rào sẽ biến mất và quái sẽ choáng 1,2 giây ở tường. Nếu nó lao hụt và đi hết tầm, hãy phản công lúc nó hồi thế.
3. Để ngắt cú húc, dùng Dash Strike khi quái còn chuẩn bị hoặc cho nó chạm bãi điện mới lúc đang lấy đà. Từ giữa sân, thử ném sớm tới khoảng `X 1,6 · Z -5,5` để bãi chạm quái mà búa bay lệch sang bên. Lần chạm đầu khi Húc Giáp đã lao chỉ làm chậm, kể cả khi cú húc kết thúc ngay sau đó. Dash Strike vẫn trừ máu và cú húc tiếp tục nếu quái còn sống.
4. Để kiểm tra sát thương, quan sát HP của Húc Giáp sau từng chiều bay qua nó. Từ 120 HP, nếu cả ba lượt đi và về đều trúng và quái chưa chịu nguồn sát thương khác, HP lần lượt là `92 → 78 → 50 → 36 → 8 → 0`.

Rào và tường cản cả đi bộ lẫn Dash. Có thể đi vòng hai bên. `Esc` tạm dừng trận. Nếu búa đang nằm đất, lời nhắc thu búa hiện lại khi tiếp tục. `R` dựng lại rào, hồi máu hai bên, dọn bãi, đưa búa về tay và quay về màn **Bắt đầu**. Địa chỉ gốc mở lại sân tập.

Để thử bãi chạm ở cuối cú húc, đi lệch từ giữa sân về phía X dương, dừng rồi ngắm ném tới khoảng `X 5,29 · Z 6,97`. Khi Húc Giáp lao tới rìa bãi và đi hết tầm, nó chuyển sang hồi thế như thường. Thao tác theo trục thế giới XZ và thời điểm ném đều ảnh hưởng kết quả. Ca tái hiện chính xác dùng `npm test`, với 28 tick đi theo `+X`, dừng và ném ở tick 29 kể từ lúc bắt đầu trận.

`npm test` chạy các ca tự động về đường ngắm, chiến đấu, Varkha, HUD và Hành trình. Có thể chạy từ thư mục dự án mà không cần mở game.

## Lao theo búa

**Lao theo búa.** Khi cầm búa, giữ chuột trái để xoay búa, rê chuột chọn hướng rồi thả trên mặt sân. Đường ngắm vàng và hai vòng đáp cho biết điểm tới, tối đa 8 m. Cú lao dừng tại vòng đáp, trước rào, tường hoặc trụ đầu tiên trên đường. Vòng cập nhật khi bạn đi chậm trong lúc xoay. Nhấn `Space` để hủy miễn phí. Đòn nặng có thể ngắt lúc xoay, nhưng khi đã lao, bạn vẫn tới điểm đáp và giảm 70% sát thương nhận vào. Đích tập không đánh trả, hãy mở trận Húc Giáp để thử phần này.

**Năng lượng.** Thanh dưới chữ Mjölnir hiển thị 70/70. Mỗi cú lao trừ 35, nên bạn lao được hai lần rồi về 0. Khi thiếu năng lượng hoặc đã áp sát vật cản theo hướng ngắm, vòng đáp ẩn và thả chuột không mất điểm. HUD Mjölnir nói rõ lý do: thiếu năng lượng, chưa có điểm ngắm trên sân hoặc vật cản chặn đường lao. Hủy bằng `Space` hoặc bị ngắt trước khi lao cũng không mất điểm. Đánh thường, Dash, Dash Strike, ném và thu vẫn dùng được khi hết năng lượng. Năng lượng không tự hồi trong phòng, hồi đầy khi sang phòng mới. Cả ba đợt quái của 1B là một phòng. Trên sân tập, nhấn `R` để nạp lại.

Ngắm sao cho quái nằm giữa đường lao hoặc giữa vùng đáp để gây đủ sát thương và choáng 1 giây. Rìa hai bên và vành ngoài chỉ gây nửa sát thương. Tia điện tỏa ra từ điểm đáp, và mục tiêu trúng hiện tia xanh cùng viền nhiễm điện quanh chân. Mỗi nhịp trừ máu trong 2 giây sau đó có một tia xanh riêng, kể cả khi số HP làm tròn chưa đổi. Một mục tiêu trúng nhiều vùng chỉ chịu đòn trực tiếp theo vùng mạnh nhất.

Thử trên sân. Đặt lại sân, giữ chuột trái, ngắm thẳng vào giữa hai đích gần rồi thả. Hai đích mất máu, hiện dấu choáng và viền xanh. Lao thêm lần nữa để thấy năng lượng về 0, rồi giữ và thả lần thứ ba để thấy Keneji không lao.

**Thử với Húc Giáp.** Mở `?encounter=charger` và chọn **Bắt đầu**.

1. Đứng ở một bên rào gỗ để quái đi vòng tới. Giữ chuột trái, ngắm vào giữa quái rồi thả. Quái mất 40 HP, hiện sao choáng 1 giây và viền xanh. Nếu quái chỉ nằm ở rìa hoặc vành ngoài, nó mất 20 HP và không choáng.
2. Lao trúng lúc quái đang húc vẫn trừ máu nhưng không làm nó choáng, giống Dash Strike.
3. Đứng yên hoặc giữ chuột trái khi vệt húc chuyển đỏ. Cú húc trừ 20 HP, Keneji khựng và lần giữ bị hủy, năng lượng giữ nguyên. Thử lại nhưng thả chuột để lao ngay khi quái phóng tới. Nếu trúng, Keneji chỉ mất 6 HP và vẫn tới đích. Lướt né đúng lúc thì không mất máu.
4. Từ vị trí đầu trận `(0, 0)`, ngắm `X 0 · Z 7` qua rào gỗ. Tâm vòng vàng và điểm đáp đều nằm trước rào ở `Z ≈ 1,19`. Giữ rồi thả lần nữa cùng hướng khi đang áp sát rào để kiểm tra năng lượng còn 35. Nhấn `R` để nạp lại.

## Trận thử Gai Nhãn

1. Mở trận Gai Nhãn bằng liên kết bên dưới hoặc thêm `?encounter=shooter` vào địa chỉ Vite, rồi chọn **Bắt đầu**. Keneji có 100 HP, Gai Nhãn có 60 HP. Bảng **Gai Nhãn** bên phải hiện HP và trạng thái của quái. [Mở trận Gai Nhãn](http://localhost:5173/?encounter=shooter)
2. Quan sát mắt sáng, ba gai lưng bật lên và vệt vàng bám theo Keneji. Khi vệt chuyển đỏ, Gai Nhãn đã khóa hướng và bắn ba viên cách nhau 0,2 giây theo cùng hướng. Dùng `WASD` đi ngang hoặc `Space` để lướt qua đường đạn. Đợi cả ba viên bay qua rồi mới quay lại. Mỗi viên gây 6 sát thương nhẹ, không làm Keneji khựng. Lướt xuyên viên đạn thì không mất máu và viên đó không trúng lại sau khi lướt xong.
3. Núp sau khối bê tông. Tường cứng chặn đạn, cản cả đi bộ lẫn Dash. Khi bạn khuất sau tường, Gai Nhãn đi vòng sang bên để tìm góc bắn.
4. Áp sát trong 2,4 giây hồi thế sau viên thứ ba. Chạm trái để đánh combo. Dash Strike gây choáng 0,5 giây và hủy lần ngắm đang chuẩn bị. Nếu quái bị choáng giữa loạt, các viên chưa bắn bị hủy, đạn đã bắn vẫn bay tiếp. Khi bạn đứng gần, Gai Nhãn lùi tối đa 1,2 giây rồi ngắm bắn tại chỗ.
5. Bấm phải để ném Mjölnir xuyên qua Gai Nhãn. Lượt đi trừ 28 HP, lượt về trừ 14 HP. Lần đầu chạm bãi điện, Gai Nhãn bị choáng 0,35 giây và hủy lần ngắm. Giảm tốc kết thúc lần đầu nó rời bãi hoặc khi bãi tắt.
6. Giữ chuột trái, ngắm vào giữa Gai Nhãn rồi thả để lao theo búa. Vùng mạnh trừ 40 HP, choáng 1 giây và hủy lần ngắm. Rìa và vành ngoài trừ 20 HP. Sau đó quái nhiễm điện và hiện viền xanh quanh chân trong hai nhịp trừ máu. Nếu đạn trúng Keneji khi đang lao, mỗi viên chỉ trừ 1,8 HP và Keneji vẫn tới đích. Trận là một phòng nên năng lượng không tự hồi, `R` nạp lại.

Trận kết thúc khi Keneji gục hoặc Gai Nhãn gục và các viên đạn đã bắn bay hết. `Esc` tạm dừng. `R` hoặc **Đặt lại sân** hồi máu hai bên, dọn đạn, dọn bãi, đưa búa về tay và quay về màn **Bắt đầu**. Địa chỉ gốc mở lại sân tập.

## Võ đài 1B · Ba đợt quái

Mở `?encounter=arena`. Mỗi đợt mở bằng màn giới thiệu. Đọc gợi ý rồi chọn **Bắt đầu đợt** hoặc nhấn `Esc`. Bảng **Võ đài 1B** bên phải hiện số đợt, HP và trạng thái từng quái. HP Keneji nằm dưới sân.

1. **Húc Giáp.** Khi nó hạ đầu lấy đà, dùng Dash Strike để ngắt. Khi vệt chuyển đỏ, lướt ngang. Nấp sau rào gỗ không cứu được bạn vì nó phá xuyên qua. Đứng giữa rào và tường bê tông rồi né đúng lúc để nó đâm tường và bị choáng.
2. **Gai Nhãn.** Đợi nó khóa hướng rồi đi ngang. Cả ba viên bay cùng hướng. Đừng quay lại đường đạn ngay sau viên đầu. Nấp sau trụ bê tông bên trái hoặc tận dụng khoảng nghỉ sau viên thứ ba để áp sát.
3. **Cả hai cùng xuất hiện.** Phát bắn đầu đến khoảng 0,5 giây sau cú húc đầu. Giữ một lượt né cho cú húc. Di chuyển ngang để tránh loạt đạn, dụ Húc Giáp vào tường hoặc trụ rồi ném búa về phía Gai Nhãn. Lao theo búa qua cả hai nếu còn đủ 35 năng lượng.

**Năng lượng trong võ đài.** Cả ba đợt là một phòng. Vào võ đài có 70/70 năng lượng. Năng lượng không hồi khi chờ, tạm dừng, dọn quái hay sang đợt. Nếu lao một lần ở đợt 1 và một lần ở đợt 2, bạn vào đợt 3 với 0 điểm và vẫn đánh thường, Dash, Dash Strike, ném và thu búa được. Nếu giữ cả hai cú, bạn vào đợt 3 với đủ 70. HP cũng giữ nguyên qua các đợt.

**Sang đợt.** Đợt kết thúc khi mọi quái của đợt còn 0 HP và không còn viên đạn nào đang bay. Màn **Đã qua đợt** cho biết năng lượng và HP mang sang. Chọn **Sang đợt** để xem màn mở đầu của đợt kế. Khi đợt mới bắt đầu, Keneji về giữa sân, búa về tay, đủ lượt Dash, rào gỗ được dựng lại và bãi điện cũ được dọn.

**Tạm dừng, chơi lại và thắng thua.**

| Thao tác | Kết quả |
| --- | --- |
| `Esc` hoặc nút **Tạm dừng** | Dừng hoặc tiếp tục đợt đang chơi. Đổi tab cũng tự dừng. |
| **Chơi lại đợt** | Dựng lại đợt hiện tại, đưa HP và năng lượng về đúng giá trị lúc bắt đầu đợt đó. Không nạp đầy. Có trong menu tạm dừng, màn qua đợt, màn thua và màn thắng. |
| `R`, **Đặt lại sân** hoặc **Chơi lại từ đầu** | Vào lại phòng, có 70/70 năng lượng và 100 HP, quay về màn mở đầu của đợt xuất phát, tức đợt 1 hoặc đợt ghi trong `&wave=`. |
| Keneji gục | Màn thua cho chọn **Chơi lại đợt** hoặc **Chơi lại từ đầu**. |
| Dọn xong đợt 3 | Màn **Hoàn thành võ đài 1B** cho chọn chơi lại đợt 3 hoặc chơi lại từ đầu. |

Muốn so sánh một đợt cụ thể, mở `?encounter=arena&wave=2` hoặc `?encounter=arena&wave=3`. Mở bằng địa chỉ này là vào phòng mới nên có đủ 70 năng lượng. Khi đó `R` và **Chơi lại từ đầu** đưa về đợt ghi trong địa chỉ. Bỏ `&wave=` để quay về đợt 1.

## Giới hạn bản thử

- Chưa có âm thanh, boon hay nâng cấp Dash và năng lượng vĩnh viễn.
- Tải lại trang sẽ mở trận từ đầu. Tính năng lưu lâu dài thuộc Phase 3.
- Lượt bay về của Mjölnir và bãi điện không bị vật cản chặn. Bãi điện sát một bức tường có thể chạm quái ở phía bên kia.
- Thông số quái, sát thương và nhịp đợt vẫn là bản thử. [Số đo và giới hạn kiểm chứng](docs/kiem-tra-28/README.md)
- Góc camera cuối chờ ảnh tham khảo.

## Phản hồi cần từ chủ dự án

- Độ khó và thời lượng của từng đợt, mục tiêu 2–3 phút tính cả thử lại.
- Khoảng lệch 0,5 giây giữa cú húc đầu và phát bắn đầu ở đợt 3 có đủ để chọn giữa ngắt, né hay lao không.
- Chơi lại đợt trả năng lượng về giá trị lúc bắt đầu đợt có phù hợp không, hay nên giữ nguyên năng lượng lúc thua.
- HP có nên giữ nguyên qua các đợt như hiện tại.
- Độ rõ của vệt húc, vệt ngắm, dấu choáng và vòng nhiễm điện khi có hai quái cùng lúc.
