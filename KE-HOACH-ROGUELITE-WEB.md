# Keneji • Kế hoạch phát triển game roguelite 3D trên web

Bản 1.1 • [10 phần của Phase 1](PHASE-01-PARTS.md) · [Hướng dẫn chơi](HUONG-DAN-CHOI.md)

[Kế hoạch chia việc và báo cáo tiến độ](PHASE-01-KENEJI.md) · [Kho mã nguồn](https://github.com/bwv-kien-lmt/rougelike_project)

## 1. Những quyết định đã có

- Ưu tiên chơi đơn ngoại tuyến trên trình duyệt PC/laptop, điều khiển bằng chuột và bàn phím. Hình ảnh 3D, camera từ trên cao có góc cố định. Bản phát hành cần mở được khi mất Internet sau khi tải về, không yêu cầu tài khoản hay dịch vụ trực tuyến.
- Mốc đầu là một bản thử chiến đấu để chủ dự án trực tiếp đánh giá. Demo tiếp theo có 2 vũ khí, mỗi lượt thắng dài 10–15 phút và người chơi chọn cửa sau từng phòng.
- Chạm chuột trái để đánh nhanh. Ba lần chạm liên tiếp tạo ba đòn có hoạt ảnh riêng. Lần thứ tư trở về đòn đầu. Keneji có thể Dash để ngắt ngay đòn 1 và 2. Với đòn 3, phải đợi vung búa xong mới được Dash.
- Giữ chuột trái để Keneji tự xoay búa và đi chậm. Rê chuột chọn hướng, thả nút để quăng búa và lao theo. Lướt né khi vận chiêu để hủy mà không mất năng lượng. Khi đã bắt đầu lao, Keneji giảm 70% sát thương nhận vào và vẫn lao tới đích nếu bị đánh trúng bằng đòn nặng.
- Chuột phải ném búa thẳng tới con trỏ trong giới hạn tầm ném. Mỗi chiều chỉ gây sát thương lên quái trên đường bay. Khi thu, búa liên tục hướng về vị trí hiện tại của Keneji, nên người chơi có thể bẻ hướng bằng cách di chuyển hoặc Dash. Lượt về gây 50% sát thương lượt đi. Khi đáp đất, búa tạo bãi điện tròn gây choáng ngắn và làm chậm. Điểm đáp và bãi điện không gây thêm sát thương.
- Khi búa nằm trên đất, Keneji chỉ được di chuyển né đòn và bấm chuột phải để thu búa. Bãi điện tồn tại tối đa 3 giây từ lúc búa đáp đất. Thu búa sớm không đặt lại thời hạn. Để búa nằm lâu hơn 3 giây cũng không kéo dài bãi điện.
- Chỉ chiêu lao theo búa tốn năng lượng. Trừ 35 một lần khi bắt đầu lao. Keneji khởi đầu với 70/70 năng lượng, dưới 35 không thể lao. Hủy, bị ngắt trước khi lao hoặc thiếu điểm không mất năng lượng. Đánh thường, Dash, Dash Strike, ném và thu búa vẫn dùng được khi năng lượng bằng 0. Năng lượng không tự hồi trong phòng và hồi đầy khi sang phòng mới. Boon hồi năng lượng hoặc nâng cấp cho hồi một lượng nhỏ là tính năng sau Phase 1.
- Keneji có 2 lượt Dash lúc đầu, tối đa 3 khi nâng cấp. Mỗi lượt tự hồi độc lập sau 1,5 giây tính từ lúc dùng. Khoảng chờ ban đầu giữa hai lần Dash là khoảng 0,5 giây. Nâng cấp rút ngắn khoảng chờ này, thời gian hồi từng lượt vẫn là 1,5 giây. Miễn sát thương suốt cú Dash. Không có Sprint.
- Khi đang cầm búa, chạm chuột trái ngay sau Dash để đập búa. Dash Strike gây sát thương bằng đòn thường đầu tiên và làm choáng quái trong phạm vi nhỏ. Đòn đánh thường tiếp theo luôn bắt đầu lại từ đòn 1.
- Dash Strike có thể ngắt đòn quái thường đang chuẩn bị tung. Với tinh anh và boss, chỉ một số chiêu có thể bị ngắt. Từng chiêu cần có quy tắc và tín hiệu báo rõ khả năng bị ngắt.
- Khi Keneji đang đánh thường hoặc xoay búa vận chiêu, đòn nhẹ của địch chỉ làm mất máu. Đòn nặng gây khựng và ngắt động tác.
- Chiêu lao theo búa gây 100% sát thương và tê liệt trên đường lao hoặc ở trung tâm vùng đáp. Hai bên đường lao và vành ngoài vùng đáp gây 50% sát thương và nhiễm điện. Mỗi mục tiêu chỉ nhận sát thương trực tiếp và trạng thái một lần theo vùng mạnh nhất trong cùng cú lao.
- Tê liệt gồm choáng 1 giây và nhiễm điện 2 giây. Nhiễm điện trừ 0,05% HP tối đa của mục tiêu mỗi giây, tổng 2 lần, tương đương 0,1% HP tối đa.
- Thất bại vẫn tích lũy tài nguyên. Người chơi có thể cày chỉ số để vượt một đoạn khó và tiết kiệm để mở vũ khí.
- Boon sẽ phát triển theo ba hướng gồm tương tác nguyên tố, biến đổi đòn đánh và phước hiếm hoặc phước đôi có điều kiện.
- Mục tiêu dài hạn là 6 vũ khí, mỗi loại có 4 dạng. Tạm tính dạng gốc nằm trong 3 dạng thường, dạng thứ tư mở nhờ nhiệm vụ ẩn.
- Chủ dự án chơi thử, điều phối viên chia việc và báo cáo. Mỗi phần có một issue và một PR do GPT-Sol thực hiện. GPT-6.3-Astra review độc lập, tác giả sửa lỗi và điều phối viên merge khi bản cuối đạt yêu cầu. Cập nhật README sau mỗi phần và mỗi phase.

## 2. Cốt truyện và cách đưa vào game

Không gian co lại, mở ra những cánh cổng đưa sinh vật ngoài hành tinh tới Trái Đất. Keneji, một thiếu niên, thiệt mạng trong một đợt càn quét. Gần đó, thần sét Thor đang hấp hối. Thor hòa máu mình vào máu Keneji, khiến cậu hồi sinh với sức mạnh thần linh, khả năng điều khiển búa Mjölnir và các thần binh khác.

Keneji phải đánh vào hang ổ DomoGon, hạ hắn, đoạt viên đá thời gian và dùng nó để khôi phục thế giới. Tạm viết tên búa là Mjölnir. Keneji là nhân vật người chơi điều khiển và là trọng tâm của bản thử.

**Các ý tưởng bổ sung để lựa chọn**

- Phòng đầu là một nút giao đổ nát, vạch đường giúp đọc khoảng cách và vết nứt không gian báo nơi quái xuất hiện. Mỗi cổng thoát hiển thị phần thưởng trước khi bước qua.
- Máu thần có thể giải thích việc Keneji hồi sinh nhiều lần. Một cách khác là mỗi lần chết, cổng không gian đưa cậu về nơi Thor truyền máu. Chưa chốt lời giải cho vòng lặp này.
- Chọn nguồn boon sau khi thử búa. Có thể dùng dấu ấn của các vị thần, năng lượng thu từ cổng hoặc cả hai. Viên đá thời gian là mục tiêu cuối câu chuyện.
- Boss demo có thể là sinh vật giữ cổng đầu tiên. Dành DomoGon cho cuối hành trình.

## 3. Các mốc bàn giao đề xuất

| Phase | Bàn giao | Khi nào có thể chuyển bước |
| --- | --- | --- |
| 0 • Thiết kế | Đã chốt bộ đòn, cặp quái đầu tiên và quy trình Git. Góc camera chi tiết chờ ảnh, dùng góc cao điều chỉnh được trong bản thử. | Có kế hoạch 10 issue, 2 phần cho mỗi GPT-Sol. Năng lượng 70/70, hồi đầy khi sang phòng mới. |
| 1A • Đánh thử | Sân 3D, Keneji, nhóm đích tập, di chuyển, hồi Dash độc lập, combo ba đòn, phân biệt chạm với giữ chuột trái và Dash Strike. | Dash ngắt ngay đòn 1–2, đợi đòn 3 vung xong. Dash Strike đập choáng gần, sát thương bằng đòn 1. Đánh thường sau đó ra đòn 1. |
| 1B • Chiến đấu | Quái lao thẳng gây đòn nặng, quái bắn đạn nhẹ từ xa, ném và thu búa, bãi điện, lao theo búa và chơi lại nhanh. | Đòn nhẹ không ngắt đánh thường hay vận chiêu. Đòn nặng ngắt vận chiêu. Nếu Keneji đã lao, nhận 30% sát thương và tiếp tục tới đích. Chủ dự án chơi thử 2–3 phút. Astra review mỗi bản tích hợp. |
| 2 • Một lượt hoàn chỉnh | Một khu, phòng dựng sẵn, cửa có thưởng, 4 loại quái thường, 1 tinh anh và 1 boss có hai giai đoạn. | Có thể thắng, thua, bắt đầu lại. Người chơi biết cách đối phó từng loại quái và có lý do chọn cửa. |
| 3 • Tích lũy và vũ khí thứ hai | Lưu tài nguyên, mua chỉ số, mở vũ khí thứ hai, hiển thị phần thưởng khi chết. | Sau vài lượt thua người chơi vượt được mốc cũ nhờ chỉ số. Vũ khí thứ hai đòi hỏi cách giữ vị trí khác. |
| 4 • Boon cho demo | 3 hệ, tổng 12 boon, chọn 1 trong 3. Ưu tiên tương tác nguyên tố và thay đổi đòn đánh. | Mỗi vũ khí có tối thiểu hai lối chơi khác nhau. Mỗi lựa chọn được đưa ra đều có cách kích hoạt. |
| 5 • Demo web | Hoàn thiện tín hiệu đòn, hình ảnh, âm thanh, giao diện, cân bằng và hiệu năng. | Chơi trọn lượt thắng 10–15 phút trên máy mục tiêu, qua review, có báo cáo lỗi và phản hồi của chủ dự án. |
| 6 • Sau demo | Thử một nhiệm vụ ẩn, một biến thể thay đổi bộ đòn, boon hiếm và boon đôi. | Khi mở khóa, người chơi có lý do đổi chiến thuật và thử lại. |
| 7 • Mở rộng | Thêm từng khu, boss, nhóm quái và thần binh, hướng đến 6 × 4 dạng và trận cuối với DomoGon. | Mỗi đợt mở rộng có đánh giá riêng về khả năng đọc đòn, tương tác boon và hiệu năng. |

Các số lượng ngoài phần quyết định đã có là đề xuất. Ước lượng cũ 108–192 giờ dành cho game 2D một người làm đã hết hiệu lực. Sau 1A, điều phối viên dùng thời gian thực hiện, tích hợp, sửa lỗi và review để dự báo 1B. Sau 1B, tính lại demo theo chi phí thực tế cho từng loại nội dung 3D và số vòng chỉnh gameplay. Không chia thời gian cho số agent vì nhiều việc phụ thuộc nhau.

## 4. Thiết kế đề xuất cho demo

**Nhịp một lượt thắng.** Bốn phòng thường × 75 giây, một phòng tinh anh 105 giây, một điểm nghỉ 45 giây và boss 150 giây. Thêm khoảng 90 giây chọn thưởng và chuyển phòng, tổng dự tính 690 giây, tức 11 phút 30 giây. Đây là ngân sách thời gian để điều chỉnh số đợt quái, không phải giới hạn đếm ngược. Ở các điểm rẽ, hiển thị biểu tượng phần thưởng trước khi chọn cửa. Có thể dùng 6 bố cục dựng sẵn, thay đổi tổ hợp quái theo lượt.

**Phối hợp quái.** Hai côn trùng đột biến nhiều chân, vỏ cứng. Húc Giáp đánh nặng, có thể bị ngắt khi lấy đà, khi đã lao thì phá vật cản yếu và chỉ bị choáng do va chạm khi đâm tường cứng. Gai Nhãn bắn ba viên nhẹ liên tiếp cùng hướng rồi nghỉ lâu. [Thiết kế trận mẫu](PHASE-01-KENEJI.md#hai-quái-đầu-tiên).

**Tài nguyên.** Thử một loại tài nguyên vĩnh viễn cho cả chỉ số và mở vũ khí. Kết thúc lượt có giao chiến được 1 mảnh, mỗi phòng chiến đấu vượt qua được thêm 2, thắng boss thưởng thêm 4. Giá nâng cấp đầu 3, mở thần binh thứ hai 12. Nếu thua sau 2 phòng thì nhận 5, mua nâng cấp còn 2. Hai lượt tương tự sẽ đủ 12. Theo dõi việc cố tình chết sớm để kiếm tài nguyên và thời gian chờ giữa hai lần nâng cấp. Thử các nhánh máu và sát thương, cho phép mua nhiều cấp. Giữ sức mạnh quái ở cùng khu ổn định để nâng cấp mang lại lợi thế rõ ràng.

**Lưu dữ liệu.** Phase 2A giữ trạng thái lượt trong bộ nhớ. Phase 3 dự kiến dùng một [bản lưu trên máy](SAVE-DESIGN.md) để giữ nguyên liệu và cấp nâng cấp qua các lượt. Ghi ngay khi người chơi nhận nguyên liệu hoặc mua nâng cấp. Nếu thua, người chơi giữ phần đã nhận. Khi đóng game rồi mở lại, người chơi bắt đầu lượt mới.

**Boon.** Dùng Sét, Gió và Lửa làm bộ thử. Cho 4 lần chọn trong một lượt hoàn chỉnh. Ví dụ, búa bay đi đánh dấu điện, khi gọi về đánh trúng cùng mục tiêu sẽ phóng sét lan. Một hướng khác cho búa đẩy đối thủ đang cháy về phía đồng đội của chúng để lửa lan rộng. Sau demo, thử boon đôi yêu cầu hai hệ và hiển thị gợi ý điều kiện. Quy định cách cộng dồn, làm mới, giới hạn số lần kích hoạt và nguồn sát thương để tránh kích hoạt lặp vô hạn.

## 5. Phương án kỹ thuật đề xuất

- TypeScript, Vite, Three.js, WebGL 2. Chờ ảnh tham khảo trước khi chọn góc nghiêng, phối cảnh, độ rộng khung hình và cách camera bám nhân vật. Dùng tia từ chuột xuống mặt đất để xác định hướng ngắm. Di chuyển và vùng sát thương trên mặt phẳng XZ, chiều cao dùng cho hoạt ảnh và hiệu ứng. Bản đầu đề xuất chơi đơn, mô hình 3D đơn giản, có bóng tiếp xúc và dấu chỉ vùng nguy hiểm.
- Mốc đánh giá đề xuất là máy Intel Iris Xe hiện tại, màn hình 1920 × 1080. Hướng tới 60 FPS, tương đương khoảng 16,7 ms mỗi khung hình. Đo khi có nhiều quái, đạn và sét lan trước khi kết luận. Giảm bóng động và độ phân giải dựng hình khi cần, giữ rõ vùng báo đòn và giao diện.
- Tách thời gian mô phỏng khỏi số khung hình hiển thị. Tạm dừng khi rời tab, xóa trạng thái giữ nút, tiếp tục sau khi người chơi chủ động quay lại. Dữ liệu vũ khí, quái và boon dùng chung các sự kiện trúng đòn, né và tiêu hao năng lượng.

Tài liệu tham khảo gồm [camera trực giao](https://threejs.org/docs/pages/OrthographicCamera.html), [ngắm bằng tia](https://threejs.org/docs/pages/Raycaster.html), [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html), [vòng lặp trình duyệt](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) và [localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage).
