# Keneji • Phiếu công việc Phase 1

[Bản kế hoạch tổng thể](KE-HOACH-ROGUELITE-WEB.md)

## Báo cáo 08 • 24/12/2026

| Hạng mục | Trạng thái |
| --- | --- |
| Vòng 46–50 | Chốt côn trùng đột biến, phá vật cản, loạt ba viên, thời điểm ngắt cú húc và quy trình Git. |
| Camera | Góc cố định từ trên cao. Chờ ảnh tham khảo từ chủ dự án. |
| Kế hoạch | [10 phần, mỗi Sol 2 issue](PHASE-01-PARTS.md). [Tiến độ chính thức](README.md) và [hướng dẫn chơi](HUONG-DAN-CHOI.md). |
| Mốc lập kế hoạch | Đã tạo 10 issue trên GitHub. Trạng thái mã và PR theo README và GitHub. |
| Tiếp theo | Ưu tiên sân tập 1A. Năng lượng đã chốt: 70/70, mỗi cú lao trừ 35, hồi đầy khi sang phòng mới. |

## Bộ đòn đã chốt

| Trạng thái và thao tác | Kết quả |
| --- | --- |
| Cầm búa, chạm chuột trái | Combo 1 → 2 → 3 → 1. Đòn 1 và 2 có thể bị người chơi ngắt ngay bằng Dash. Đòn 3 phải vung xong mới Dash được. Giới hạn này chỉ áp dụng cho thao tác né của người chơi. |
| Cầm búa, giữ chuột trái | Keneji tự xoay búa và đi chậm. Rê chuột chọn hướng, thả để quăng và lao theo búa. Chỉ trong lúc lao, Keneji được giảm 70% sát thương nhận vào và vẫn tới đích khi trúng đòn nặng. |
| Lướt né (Dash) | Khởi đầu 2 lượt, tối đa 3, mỗi lượt hồi độc lập sau 1,5 giây. Hai cú Dash ban đầu cách nhau khoảng 0,5 giây, nâng cấp chỉ rút ngắn khoảng chờ giữa các cú. Miễn sát thương suốt cú lướt. Không có Sprint. Dash hủy vận chiêu miễn phí, nhả nút cũ không phát sinh đòn. |
| Dash Strike | Cầm búa và chạm trái ngay sau Dash để đập búa gây sát thương bằng đòn thường 1 và làm choáng trong phạm vi nhỏ. Lần đánh thường tiếp theo bắt đầu lại từ đòn 1. |
| Ngắt đòn địch | Dash Strike ngắt quái thường đang chuẩn bị ra đòn. Với tinh anh và boss, xác định khả năng bị ngắt riêng cho từng chiêu. |
| Bị đánh khi đánh thường hoặc vận chiêu | Đòn nhẹ chỉ làm mất máu. Đòn nặng làm khựng và ngắt động tác, kể cả đòn 3. Nếu bị ngắt trước khi lao, không trừ 35 năng lượng. |
| Cầm búa, nhấn chuột phải | Ném thẳng tới điểm trỏ, giới hạn ở tầm tối đa. Chỉ gây sát thương cho mục tiêu trên đường búa bay đi. |
| Búa đáp đất | Theo #21, lần đáp tạo bãi điện tròn khi sân đã hết bãi cũ. Bãi đứng yên 3 giây mô phỏng và gây hiệu ứng ở lần chạm đầu của từng mục tiêu. Sát thương chỉ đến từ đường bay của búa. |
| Búa nằm đất | Chỉ di chuyển né đòn và nhấn chuột phải để thu búa. Khóa cả chạm và giữ chuột trái. Hết bãi điện không tự thu búa. |
| Thu búa | Mỗi bước di chuyển của búa đều cập nhật hướng về vị trí hiện tại của Keneji. Đi bộ hoặc Dash khi búa đang về sẽ đổi đường bay. Mục tiêu trúng lượt về chịu 50% sát thương lượt đi. Thu sớm không xóa ngay bãi điện và không đặt lại thời hạn 3 giây. |
| Năng lượng | Khởi đầu 70/70. Chỉ trừ 35 một lần khi cú lao thực sự bắt đầu, HUD hiển thị 70 → 35 → 0. Dưới 35 không thể lao. Hủy bằng Dash, bị ngắt trước khi lao hoặc thiếu điểm đều không mất năng lượng. Đánh thường, Dash, Dash Strike, ném và thu vẫn dùng được ở 0 theo điều kiện vốn có. Không tự hồi trong phòng, hồi đầy khi sang phòng mới. Cả ba đợt 1B là một phòng nên năng lượng giữ nguyên giữa các đợt. Boon hồi năng lượng và nâng cấp cho hồi một lượng nhỏ để sau Phase 1. |

## Sát thương và hiệu ứng điện

**Trọng kích chuột phải.** Xét riêng hai chiều bay. Nếu lượt đi gây 100 sát thương thì mục tiêu chỉ trúng lượt về chịu 50, mục tiêu trúng cả hai chịu 150 trước các hiệu ứng khác. Đề xuất mỗi chiều chỉ tính một lần trên mỗi quái, kể cả khi người chơi bẻ hướng búa quay qua cùng mục tiêu. Nếu thu 2 giây sau lúc đáp, bãi điện còn tối đa 1 giây. Nếu đợi 4 giây mới thu thì bãi đã hết, lượt thu vẫn gây sát thương trên đường về.

**Phòng thủ.** Với cùng một đòn gây 100 sát thương và không có hiệu ứng khác, Keneji mất 0 HP trong Dash, 30 HP trong lúc lao theo búa và 100 HP khi đứng giữa hai lần Dash.

**Hồi lượt độc lập.** Nếu dùng hai lượt ở giây 0 và 0,5 thì chúng hồi lần lượt ở giây 1,5 và 2. Nếu dùng lại ngay ở giây 1,5, lượt đó sẽ hồi tiếp ở giây 3. Lượt thứ hai vẫn hồi ở giây 2. Khi nâng cấp lên 3 lượt mà chưa giảm khoảng chờ, người chơi có thể Dash ở giây 0, 0,5 và 1. Thời gian miễn sát thương chỉ kéo dài trong động tác Dash.

**Chiêu lao bằng chuột trái.** Tính phần trăm theo sát thương cơ bản của chiêu lao. Đây là hiệu ứng riêng với bãi điện của trọng kích.

| Vị trí quái trong chiêu lao | Sát thương trực tiếp | Trạng thái |
| --- | --- | --- |
| Trên đường lao hoặc trong tâm vùng đáp | 100% | Tê liệt gồm nhiễm điện 2 giây và choáng 1 giây |
| Hai bên đường lao hoặc vành ngoài vùng đáp | 50% | Nhiễm điện 2 giây |
| Ngoài các vùng trên | 0% | Không có |

**Nhiễm điện** trừ 0,05% HP tối đa mỗi giây, đúng 2 lần trong 2 giây. Mỗi lần bằng HP tối đa × 0,0005. Quái có 10.000 HP tối đa mất 5 HP mỗi lần dù hiện chỉ còn 2.000 HP. Tê liệt gồm cùng một hiệu ứng nhiễm điện và 1 giây choáng. Khi hết choáng còn 1 giây nhiễm điện.

**Vùng chồng nhau.** Trong cùng một cú lao, mỗi mục tiêu nhận đúng một lần sát thương trực tiếp và một bộ hiệu ứng của vùng mạnh nhất. Nếu quái chạm rìa trước rồi nằm trong tâm khi Keneji đáp, áp dụng 100% và tê liệt một lần. Không khóa kết quả theo vùng chạm đầu tiên. Hai lần mất HP do nhiễm điện tính riêng.

**Ví dụ cân bằng.** Giả sử chiêu lao gây 200 sát thương cơ bản, quái có 10.000 HP tối đa và không có giảm sát thương. Quái trúng tâm và rìa mất tổng cộng 210 HP sau 2 giây, gồm 200 trực tiếp và 10 do nhiễm điện. Quái chỉ ở rìa mất 110 HP và không bị choáng.

## Đề xuất để thử, chưa phải thông số đã chốt

**Chạm và giữ.** Bắt đầu hoạt ảnh chuẩn bị ngay khi nhấn chuột trái. Nhả trước ngưỡng thử 180 ms thì ra đòn thường ngay lúc nhả. Nếu giữ đủ lâu, chuyển sang xoay và ngắm, không gây đòn thường hay tăng bước combo. Mỗi lần nhấn chỉ có một kết quả. Hủy lệnh đang giữ khi đổi tab, mất tiêu điểm, reset hoặc lướt hủy. Bỏ qua thao tác trái khi búa nằm đất, kể cả khi người chơi giữ nút cho đến lúc búa về tay.

**Bãi điện, cập nhật Phase 1.5 theo #21.** Sân có tối đa một bãi điện, tồn tại đúng 3 giây mô phỏng tại điểm đáp. Trong lúc bãi còn hiệu lực, búa vẫn ném và thu bình thường. Chỉ một lần đáp mới từ tick hết hạn trở đi mới tạo bãi tiếp theo. Búa đã nằm đất tiếp tục chờ thu về. Mỗi mục tiêu bị choáng 0,35 giây ở lần chạm đầu, kể cả khi vào bãi muộn. Giảm tốc kết thúc ở lần rời đầu hoặc khi bãi tắt, tùy mốc nào đến trước. Cùng bãi chỉ tác động một lần trên từng mục tiêu. Nếu Húc Giáp đang lao ở lần chạm đầu, nó chỉ bị làm chậm, kể cả khi cú húc kết thúc ngay sau đó. Bãi điện không trừ máu hay gây nhiễm điện.

**Dash Strike.** Thử cho người chơi 0,25 giây sau khi Dash kết thúc để nhấn chuột trái. Xét lúc nhấn để tránh mất cơ hội vì thời gian nhả chuột. Chạm nhanh kích hoạt cú đập, giữ lâu vẫn vận chiêu. Mỗi Dash chỉ mở một lần đánh. Đề xuất phạm vi bán kính 1,5 lần bề rộng vai Keneji quanh điểm đập, choáng 0,5 giây. Hiển thị vòng tác động nhỏ, dễ phân biệt với bãi điện và trường điện từ. Chưa gán thêm nhiễm điện cho Dash Strike.

**Ngắt đòn.** Nếu ngắt trước khi búa chạm thì bỏ sát thương chưa phát. Nếu búa đã trúng thì giữ kết quả. Đề xuất nhấn Dash quá sớm ở đòn 3 không tiêu lượt. Khi bị đánh ngắt lúc xoay búa, thao tác nhả nút cũ không kích hoạt lao hay Dash Strike.

**Thao tác khác.** WASD di chuyển theo màn hình. Space để lướt né, R chơi lại trong sân thử, Esc tạm dừng.

## Hai quái đầu tiên

Cả hai là côn trùng đột biến, vỏ cứng và nhiều chân. Húc Giáp lao thẳng gây đòn nặng, phá được vật cản yếu. Gai Nhãn bắn ba viên nhẹ theo một hướng rồi nghỉ lâu. Tên, cự ly và thông số nhịp dưới đây là đề xuất. Đơn vị khoảng cách là một chiều dài Dash. Mốc thử là 100 HP cho Keneji, độ bền quái tính theo sát thương đòn thường 1.

| Thuộc tính | Húc Giáp | Gai Nhãn |
| --- | --- | --- |
| Nhìn từ trên cao | Sáu chân to, thân bè, vỏ dày, hai tấm giáp đầu khép lại thành mũi nêm | Sáu chân mảnh, vỏ cứng thuôn dài, mắt lớn, ba gai lưng lần lượt hạ xuống theo từng phát |
| Phát hiện | Trong 5 lần chiều dài Dash và có đường nhìn tới Keneji | Trong 6 lần chiều dài Dash và có đường nhìn tới Keneji |
| Vị trí tấn công | Áp sát đến khi cách tối đa 3 lần chiều dài Dash | Giữ khoảng cách 2–4 lần chiều dài Dash, lùi nếu bị áp sát |
| Độ bền ban đầu | 6 lần sát thương đòn 1 | 3 lần sát thương đòn 1 |
| Đòn đánh | Lao thẳng gây 20 sát thương nặng | Ba viên cùng hướng, mỗi viên 6 sát thương nhẹ, đề xuất cách nhau 0,2 giây |
| Báo trước | Hạ đầu và cào đất. Vệt hình nêm xoay theo mục tiêu 0,45 giây rồi khóa hướng 0,35 giây | Ba gai xòe ra, mắt sáng dần trong 0,6 giây. Đường ngắm mảnh khóa trước lúc bắn 0,2 giây |
| Sau khi ra đòn | Lao tối đa 3 lần chiều dài Dash, trúng mỗi mục tiêu tối đa một lần. Hồi thế 0,9 giây nếu hụt | Khóa hướng trước viên đầu, giữ nguyên cả loạt. Đề xuất đạn bay một chiều dài Dash trong 0,35 giây và nghỉ 2,4 giây sau viên thứ ba trước khi ngắm lại |

### Người chơi có thể làm gì

- **Húc Giáp.** Dash Strike có thể ngắt khi quái chuẩn bị lao. Khi đã lao, người chơi phải né. Cú húc phá vật cản yếu và tiếp tục theo hướng đã khóa. Chỉ va vào tường cứng mới khiến nó dừng và bị choáng do va chạm. Đề xuất choáng 1,2 giây. Lao hụt chỉ hồi thế.
- **Gai Nhãn.** Đi ngang đến khi cả ba viên bay qua rồi phản công trong khoảng nghỉ. Không ngắm lại giữa loạt. Bị choáng khi ngắm thì hủy phát bắn. Đạn đã rời quái tiếp tục bay.
- **Cả hai.** Khi mất đường nhìn, quái tìm góc tiếp cận thay vì tấn công xuyên tường. Quái bị ngắt đòn xóa dấu báo, sau khi hết choáng phải chuẩn bị lại từ đầu. Khi chỉ còn một quái ngoài tầm phát hiện, cho nó tiến về vị trí cuối thấy Keneji để tránh bế tắc.

### Trận mẫu 1B

| Đợt | Bố trí | Câu hỏi cho buổi chơi thử |
| --- | --- | --- |
| 1 | Một Húc Giáp, rào yếu và tường bê tông cứng phía sau, hai đường né bên hông | Có thấy rõ lúc còn ngắt được và lúc phải né để quái đâm tường không? |
| 2 | Một Gai Nhãn đứng lệch trục, có một trụ bê tông làm vật chắn | Có thể đi ngang né cả loạt ba viên, tận dụng khoảng nghỉ để gọi búa về không? |
| 3 | Một Húc Giáp phía trước và một Gai Nhãn ở góc chéo. Cho phát bắn đầu lệch thời điểm cú húc đầu khoảng 0,5 giây | Người chơi có đủ thời gian chọn giữa ngắt cú húc, giữ Dash để né hoặc lao qua nhóm quái không? |

Cho phép chọn lại từng đợt trong sân thử để so sánh. Mục tiêu 2–3 phút tính cả thời gian thử lại, không kéo dài đợt bằng cách buộc người chơi chờ. Với cú húc đề xuất 20 sát thương, người chơi mất 20 HP và bị ngắt nếu đang vận chiêu, mất 6 HP và đi tới đích nếu đang lao theo búa, mất 0 HP trong Dash. Đạn nhẹ 6 sát thương không ngắt vận chiêu.

## Phân công dự kiến

| Người phụ trách | 1A • Sân tập | 1B • Trận thử |
| --- | --- | --- |
| Sol A • Nền tảng và tích hợp | Khung web, vòng lặp, cấu hình chung, camera, chiếu chuột xuống sân và tích hợp. | Tạm dừng, reset, phối hợp các hệ thống, bàn giao bản chạy. |
| Sol B • Điều khiển | Hồi độc lập 1,5 giây mỗi lượt, tối đa 2–3 lượt, khoảng chờ ban đầu 0,5 giây. Chỉ dùng lượt khi Dash thực sự bắt đầu. Tách chạm sau Dash và giữ để vận chiêu. | Đi chậm, xử lý hủy khi né hoặc bị đòn nặng ngắt trong lúc vận. Đã lao thì tiếp tục tới đích. Khởi đầu 70/70, trừ 35 khi bắt đầu lao, chặn lao dưới 35. Ném, thu ở 0 năng lượng. Hồi đầy khi vào phòng mới, tách khỏi việc tạo đợt quái. |
| Sol C • Mjölnir | Combo, thời điểm ngắt đòn 1–2, mốc vung xong đòn 3, Dash Strike dùng sát thương đòn 1, vùng đập nhỏ và đặt lại combo. | Dùng vị trí hiện tại của Keneji để cập nhật hướng thu kể cả khi Dash. Ghi nhận mục tiêu theo quỹ đạo thực của từng chiều. Cung cấp thời điểm búa đáp, mã cú lao, đường lao, hai rìa, tâm và vành ngoài vùng đáp. |
| Sol D • Mục tiêu và quái | Đích tập có phản hồi choáng trong và ngoài phạm vi Dash Strike, một lần trúng mỗi nhát trên mỗi mục tiêu. | Húc Giáp phá rào, choáng tường cứng, Gai Nhãn bắn ba viên, xử lý choáng khi chuẩn bị ra đòn, bãi điện tối đa 3 giây, sát thương lượt về × 0,5. Chọn vùng mạnh nhất theo từng cú lao và mục tiêu. Sát thương nhận vào × 0 khi Dash, × 0,3 khi lao theo búa. Nhiễm điện 2 lần theo HP tối đa và choáng 1 giây khi tê liệt. |
| Sol E • Hình ảnh và giao diện | Mô hình sân, Keneji, búa, ba hoạt ảnh thường, cú đập Dash Strike, báo choáng và hiển thị hồi từng lượt Dash. | Hiển thị máu, năng lượng, vệt lao hình nêm và đường ngắm mảnh, xóa tín hiệu khi bị ngắt. Phân biệt bãi điện khi ném với trường điện khi lao, tín hiệu choáng và nhiễm điện. |
| Astra 6.3 • Review độc lập | Kiểm tra ngắt đòn 1–2 so với 3, Dash Strike bằng đòn 1, không phát kèm đánh thường và trả combo về 1, hồi từng lượt, nâng cấp chỉ rút ngắn khoảng chờ, giới hạn 3 lượt, mất tiêu điểm và reset. | Đối chiếu 35 năng lượng, ném và thu ở 0, bẻ đường về khi Dash, hệ số 50%, bãi tối đa 3 giây, miễn sát thương suốt Dash và giảm 70% khi lao mà không bị dừng, ngắt đòn quái lúc lấy đà, ưu tiên vùng mạnh nhất, 2 lần mất 0,05% HP tối đa và thời hạn choáng. |

**Phân công chính thức.** [Danh sách 10 phần](PHASE-01-PARTS.md) quy định đầu việc theo issue. Tác giả mở PR và sửa lỗi. Astra 6.3 review từng bản cuối. Điều phối viên merge sau review, tổng hợp README và cập nhật hướng dẫn khi có thay đổi.

## Phiếu chơi thử cho chủ dự án

**1A, khoảng một phút.** Thử Dash ngay giữa từng đòn 1, 2, 3. Lướt tới hai đích gần nhau và chạm trái để đập búa. Đánh tiếp để nhận ra hoạt ảnh đòn 1. So sánh với giữ trái sau Dash. Quan sát đích ngoài phạm vi và lúc hai lượt né hồi lại. Ghi nhận khi nào bị hụt Dash Strike hoặc vô tình tung nhầm đòn.

**1B, khoảng 2–3 phút.** Ném ở 0 năng lượng. Bấm thu rồi Dash ngang khi búa đang bay về để kéo đường búa qua một quái đứng lệch. Quan sát quỹ đạo và sát thương lượt về. So sánh cùng một đòn địch khi Dash và khi lao theo búa. Thử thu sớm, để búa nằm quá 3 giây và lao qua nhóm quái để quan sát vùng giữa, rìa và điểm đáp. Trong lúc xoay búa, thử nhận một đòn nhẹ và một đòn nặng để đánh giá độ rõ của tín hiệu và cảm giác bị ngắt.

## Báo cáo khi bàn giao mỗi mốc

- Mốc, phiên bản và đường dẫn có thể chơi khi đã có bản chạy.
- Việc từng agent đã hoàn thành, bằng chứng và tính năng còn thiếu.
- Kết quả review của Astra, lỗi ảnh hưởng đến chơi thử, người sửa và tình trạng xem lại.
- Hiệu năng đã đo kèm thiết bị, độ phân giải và cảnh đo. Ghi rõ khi chưa đo.
- Phản hồi của chủ dự án, quyết định thực hiện, câu hỏi còn mở và phần việc kế tiếp.
