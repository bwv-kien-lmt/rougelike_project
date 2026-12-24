# Keneji • Kế hoạch Phase 1

Mốc 1A gồm phần 01–05 để chơi thử sân tập sớm. Mốc 1B gồm phần 06–10 cho trận chiến ba đợt. Mỗi phần có một issue, một agent phụ trách, một PR và một lần review độc lập của GPT-6.3-Astra. [Đặc tả chiến đấu](PHASE-01-KENEJI.md) · [Hướng dẫn chơi](HUONG-DAN-CHOI.md)

Sau 01 có thể làm 02 và 04 song song. Phần 03 cần điều khiển của 02. Sau 05 có thể làm 06, 08 và 09 song song. Phần 07 cần trạng thái búa của 06. Sau 07–09 mới tích hợp 10. Mỗi GPT-Sol phụ trách 2 phần. Điều phối quản lý phụ thuộc, báo cáo và merge sau khi Astra chấp thuận phiên bản cuối.

## Theo dõi issue

| Phần | Issue | GPT-6.2-Sol | Sau khi merge |
| --- | --- | --- | --- |
| 1 | [#1 · Khởi tạo sân 3D và giao diện chung cho các module](https://github.com/bwv-kien-lmt/rougelike_project/issues/1) | A | Khởi đầu |
| 2 | [#2 · Điều khiển Keneji và hai lượt Dash](https://github.com/bwv-kien-lmt/rougelike_project/issues/2) | B | #1 |
| 3 | [#3 · Combo ba đòn và Dash Strike](https://github.com/bwv-kien-lmt/rougelike_project/issues/3) | C | #2 |
| 4 | [#4 · Đích tập và xử lý sát thương, choáng](https://github.com/bwv-kien-lmt/rougelike_project/issues/4) | D | #1 |
| 5 | [#5 · Bàn giao 1A với hình ảnh Keneji và sân tập](https://github.com/bwv-kien-lmt/rougelike_project/issues/5) | E | #2, #3, #4 |
| 6 | [#6 · Ném, bẻ hướng thu Mjölnir và bãi điện](https://github.com/bwv-kien-lmt/rougelike_project/issues/6) | C | #5 |
| 7 | [#7 · Lao theo búa, trường điện và phản ứng khi trúng đòn](https://github.com/bwv-kien-lmt/rougelike_project/issues/7) | B | #6 |
| 8 | [#8 · Húc Giáp, tường cứng và vật cản yếu](https://github.com/bwv-kien-lmt/rougelike_project/issues/8) | D | #5 |
| 9 | [#9 · Gai Nhãn và loạt ba viên đạn nhẹ](https://github.com/bwv-kien-lmt/rougelike_project/issues/9) | E | #5 |
| 10 | [#10 · Tích hợp ba đợt chiến đấu và bàn giao Phase 1](https://github.com/bwv-kien-lmt/rougelike_project/issues/10) | A | #7, #8, #9 |

## Quy trình Git

1. Mỗi phần bắt đầu từ main đã tích hợp các phần phụ thuộc. Agent nhận một issue và làm việc trên nhánh riêng. Đề xuất đặt tên nhánh `p1-01-foundation`, thay số và chủ đề tương ứng.
2. Mọi commit dùng mẫu `refs #<mã issue> : <nội dung thực hiện> - <mô tả nếu có>`. Bỏ dấu gạch cuối nếu không có mô tả. Ví dụ `refs #3 : Thêm Dash Strike - Đưa combo về đòn đầu sau cú đập`.
3. Cập nhật đúng dòng trong README, thêm ghi chú tính năng, cách trải nghiệm và giới hạn của phần đó. Hướng dẫn chơi phải khớp với tính năng đã có. Phần 05 tổng kết 1A. Phần 10 tổng kết 1B và toàn Phase 1. Bản tổng kết nêu rõ PR, phần đã chơi được, lỗi còn mở và phản hồi cần lấy.
4. Agent đẩy nhánh và tạo PR về main, dùng `Closes #<mã issue>`, nêu thay đổi và bằng chứng thực tế. Không tự merge. Nếu các PR cùng sửa README, cập nhật theo main, giữ tiến độ đã có của các phần khác.
5. Một GPT-6.3-Astra độc lập đọc diff trên đúng mã HEAD của PR, đối chiếu issue, các cơ chế liên quan và tài liệu. Ghi rõ phát hiện, tệp, mức độ, phạm vi chưa xác minh và kết luận. Nếu đổi mã, người viết sửa và Astra xem lại bản mới. Dùng kết luận của agent review độc lập khi các agent dùng chung tài khoản GitHub.
6. Điều phối viên chỉ merge sau khi Astra đồng ý và không còn lỗi chặn. Đề xuất squash với tiêu đề theo mẫu commit, giữ tham chiếu đóng issue trong nội dung. Kiểm tra trạng thái issue và README sau merge rồi mới mở phần phụ thuộc.

## P1.01 • Khởi tạo sân 3D và giao diện chung cho các module

GPT-Sol A · Khởi đầu

Dựng trang web TypeScript, Vite, Three.js, sân tập 3D có ánh sáng, camera cao chỉnh được và điểm ngắm chuột trên mặt đất. Khai báo đơn vị, vòng lặp, trạng thái, lệnh và sự kiện chung đủ để các module sau tích hợp độc lập.

**Bàn giao.** Có lệnh cài đặt và chạy ở README. Mở trang thấy sân có chiều sâu và điểm ngắm. Tạm dừng khi mất tiêu điểm. Không khóa góc máy cuối trước khi có ảnh.

## P1.02 • Điều khiển Keneji và hai lượt Dash

GPT-Sol B · Sau phần 1

WASD theo màn hình, ngắm chuột, nhận chạm và giữ, khóa menu chuột phải trên sân. Dash bằng Space, miễn sát thương trong lúc lướt. Mỗi lượt hồi độc lập 1,5 giây. Khoảng cách giữa hai lần dùng 0,5 giây có thể nâng cấp, sức chứa từ 2 lên tối đa 3. Không Sprint.

**Bàn giao.** Hai lần ở 0 và 0,5 giây hồi ở 1,5 và 2 giây. Bỏ lệnh giữ khi đổi tab. Cung cấp sự kiện bắt đầu và kết thúc Dash.

## P1.03 • Combo ba đòn và Dash Strike

GPT-Sol C · Sau phần 2

Chuột trái chạm để đánh theo chuỗi 1–2–3, có hướng và vùng trúng riêng. Có thể Dash ngắt ngay 1–2, phải đợi đòn 3 vung xong. Nhấn đánh ngay sau Dash tạo cú đập choáng nhỏ với sát thương bằng đòn 1.

**Bàn giao.** Sau Dash Strike, lần đánh tiếp theo là đòn 1. Mỗi lần chạm chỉ sinh một đòn. Không phát đòn thường khi giữ để vận chiêu.

## P1.04 • Đích tập và xử lý sát thương, choáng

GPT-Sol D · Sau phần 1

Tạo nhóm đích tập, xử lý va chạm theo vùng, máu, choáng, hồi phục đích và phản hồi trúng. Hỗ trợ tác động nhẹ, nặng, mã đòn, trạng thái có thể ngắt và chống gây trùng theo khung hình.

**Bàn giao.** Đích trong vùng Dash Strike nhận đúng một lần sát thương và choáng, đích ngoài vùng không bị ảnh hưởng. Có thể đặt lại sân.

## P1.05 • Bàn giao 1A với hình ảnh Keneji và sân tập

GPT-Sol E · Sau phần 2, 3, 4

Mô hình gốc Keneji và búa, ba động tác phân biệt rõ, cú đập Dash Strike, dấu trúng và hiển thị từng lượt Dash. Bố cục sân hậu tận thế đọc được từ camera cao. Ghép các module 1A.

**Bàn giao.** Người chơi có thể tự vào sân, di chuyển, đánh đích và thử hủy đòn. Ghi cách chơi và trạng thái mốc 1A sau review.

## P1.06 • Ném, bẻ hướng thu Mjölnir và bãi điện

GPT-Sol C · Sau phần 5

Chuột phải ném tới điểm ngắm có giới hạn, gọi về bám theo vị trí hiện tại của Keneji. Lượt đi 100%, về 50%. Chỉ đường bay gây sát thương. Bãi tròn khi đáp gây choáng ngắn và chậm, tối đa 3 giây từ lúc đáp, thu không đặt lại thời hạn.

**Bàn giao.** Ném và thu được ở 0 năng lượng. Dash bẻ được quỹ đạo thu. Búa nằm đất chỉ di chuyển, né và thu. Bãi hết không tự thu búa.

## P1.07 • Lao theo búa, trường điện và phản ứng khi trúng đòn

GPT-Sol B · Sau phần 6

Giữ trái đi chậm và xoay, rê chuột ngắm, thả để lao. Hủy bằng Dash miễn phí, chỉ trừ 35 khi lao. Đường và tâm đáp gây 100% kèm choáng 1 giây và nhiễm điện. Hai rìa và vành ngoài gây 50% kèm nhiễm điện. Mỗi mục tiêu chỉ nhận vùng mạnh nhất.

**Bàn giao.** Nhiễm điện trừ 0,05% HP tối đa mỗi giây, 2 lần. Đòn nhẹ không ngắt vận, đòn nặng ngắt trước khi lao. Khi đã lao giảm 70% sát thương và không bị ngắt. Khởi đầu 70/70, mỗi cú lao thực sự trừ 35, HUD hiển thị 70 → 35 → 0. Dưới 35 không thể lao. Hủy, bị ngắt trước khi lao hoặc thiếu điểm không mất năng lượng. Ở 0 vẫn đánh thường, Dash, Dash Strike, ném và thu theo điều kiện vốn có. Không tự hồi trong phòng, hồi đầy khi sang phòng mới. Việc vào phòng tách khỏi việc tạo đợt quái. Boon và nâng cấp hồi năng lượng để sau Phase 1.

## P1.08 • Húc Giáp, tường cứng và vật cản yếu

GPT-Sol D · Sau phần 5

Côn trùng đột biến nhiều chân, giáp cứng. Phát hiện, áp sát, báo hướng, khóa hướng, lao thẳng đòn nặng rồi hồi thế. Choáng ngắt được lúc chuẩn bị. Khi đã lao, Dash Strike không dừng được quái.

**Bàn giao.** Phá vật cản yếu và lao tiếp. Đâm vào tường cứng thì dừng và choáng. Không tự choáng khi lao hụt. Vật bị phá mất cả mô hình lẫn va chạm.

## P1.09 • Gai Nhãn và loạt ba viên đạn nhẹ

GPT-Sol E · Sau phần 5

Côn trùng nhiều chân, vỏ cứng, dáng hẹp khác Húc Giáp. Giữ khoảng cách, ngắm một lần, bắn liên tiếp ba viên cùng hướng rồi nghỉ lâu. Hiển thị báo đòn và quỹ đạo đạn dễ thấy.

**Bàn giao.** Không đổi hướng khi Keneji di chuyển giữa loạt. Mỗi viên gây đòn nhẹ không ngắt vận. Vật chắn cứng cản đạn. Có khoảng nghỉ để phản công.

## P1.10 • Tích hợp ba đợt chiến đấu và bàn giao Phase 1

GPT-Sol A · Sau phần 7, 8, 9

Tích hợp võ đài, Húc Giáp, Gai Nhãn và đợt phối hợp. Hoàn thiện tạm dừng, chơi lại từng đợt, thắng thua, reset trạng thái và hướng dẫn trong game. Dọn lỗi tích hợp. Cả ba đợt là một phòng, chỉ gọi hồi năng lượng khi vào phòng chứ không gọi khi tạo đợt, nên năng lượng giữ nguyên giữa các đợt.

**Bàn giao.** Có đường dẫn hoặc cách khởi chạy rõ ràng. README tổng kết từng phần, mốc 1B và Phase 1. Hướng dẫn chơi khớp bản bàn giao, nêu việc chưa hoàn thành và phản hồi cần lấy từ chủ dự án.
