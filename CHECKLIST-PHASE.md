# Keneji — Checklist phát triển game

**Đã tích hợp 7/7 phần của Phase 1.5. Phase 2A đã có luồng chơi hai phòng và bộ kiểm thử bàn giao.** Mục tiêu của bản demo web là một lượt chơi 10–15 phút trên PC với hai vũ khí, nhiều cách kết hợp boon và phần thưởng tích lũy kể cả khi thua.

Đánh dấu từng việc khi hoàn thành. Đánh dấu cả phase khi đã kiểm tra được kết quả bàn giao. Các số lượng nội dung sau Phase 1 là mục tiêu dự kiến để cân bằng qua chơi thử.

## Từ bản thử chiến đấu đến demo web

- [x] **Phase 1 — Bản thử chiến đấu 3D** · [Đã tích hợp 10/10 phần](README.md#tổng-kết-phase-1)
  - [x] **1A** — Dựng sân tập, camera góc cao, điều khiển Keneji, combo ba đòn, Dash và Dash Strike.
  - [x] **1B** — Hoàn thiện ném, thu và lao theo Mjölnir. Ba đợt quái trong một phòng dùng chung 70 năng lượng, mỗi cú lao tốn 35 điểm.
  - [x] Tích hợp Húc Giáp, Gai Nhãn, vật cản, thắng thua và chơi lại từng đợt.
  - [x] Nhận phản hồi chơi thử. Giữ cách điều khiển đơn giản, nhịp nhanh, combo nối Dash mượt, áp lực từ cách quái ngắm mục tiêu, màu sắc tươi sáng và hoạt ảnh mượt.

- [x] **Phase 1.5 — Hoàn thiện cảm giác chiến đấu** · [Bàn giao kỹ thuật](README.md#bàn-giao-phase-15)
  - [x] [#23](https://github.com/bwv-kien-lmt/rougelike_project/issues/23) Đồng bộ vòng ngắm và điểm đáp khi lao vào rào, tường hoặc trụ. Đã kiểm tra trên LAN, lần lao bị chặn ngay tại rào giữ nguyên năng lượng. [PR #29](https://github.com/bwv-kien-lmt/rougelike_project/pull/29)
  - [x] Khi bị chặn hoàn toàn, HUD báo đường lao bị chặn. Vòng ngắm, lời nhắc và thao tác thả chuột dùng chung kết quả kiểm tra. [PR #31](https://github.com/bwv-kien-lmt/rougelike_project/pull/31)
  - [x] [#21](https://github.com/bwv-kien-lmt/rougelike_project/issues/21) Giữ bãi điện đầu tiên tại chỗ đủ 3 giây. Ném và thu tiếp vẫn gây sát thương nhưng không thay, gia hạn hay tạo thêm bãi. Chỉ lần đáp mới khi bãi cũ đã hết hạn mới tạo bãi tiếp theo.
  - [x] Mỗi quái chạm bãi lần đầu chịu choáng 0,35 giây và chậm đến khi rời bãi hoặc bãi tắt. Húc Giáp đang lao miễn choáng. Quay lại cùng bãi không kích hoạt lại. Bãi không gây sát thương.
  - [x] Giảm sát thương ném còn 28 và thu còn 14. Khi chưa có nâng cấp, Húc Giáp đầy 120 HP còn 8 HP sau lần ném thứ ba và gục ở lần thu thứ ba nếu trúng đủ cả hai chiều.
  - [x] Thử đứng yên ném và thu búa liên tục ở đợt 1. Trong mô phỏng ngắm thẳng, Húc Giáp kịp phản công và Keneji còn 80 HP. [PR #22](https://github.com/bwv-kien-lmt/rougelike_project/pull/22)
  - [x] [#25](https://github.com/bwv-kien-lmt/rougelike_project/issues/25) Mở trận riêng với Varkha, Mẫu Chúa Khe Nứt tại `?encounter=boss`. Boss có 1.650 HP, vỡ giáp ở 50% máu, có đòn khóa hướng, vết nứt truy đuổi, sóng chấn động và thời điểm lộ lõi để phản công. [PR #32](https://github.com/bwv-kien-lmt/rougelike_project/pull/32)
  - [x] Kiểm tra bản `262943a` trên máy chủ qua địa chỉ LAN bằng Chromium. Vào trận với 100 HP và 70 năng lượng, thấy Varkha báo húc, tạm dừng bằng Esc và đặt lại bằng R. Cả 42 kiểm thử và bước build đều đạt.
  - [x] [#27](https://github.com/bwv-kien-lmt/rougelike_project/issues/27) Hoàn thiện giáp, chân, lưỡi hái và hoạt ảnh hai pha của Varkha. Đặt trận đấu giữa giao lộ đổ nát cạnh cổng không gian. Astra đã duyệt sau khi kiểm tra 2.160 góc camera và 46/46 kiểm thử. [PR #33](https://github.com/bwv-kien-lmt/rougelike_project/pull/33) đã ghép vào `main` tại `3cf5a3b`.
  - [x] Đối chiếu ảnh trước và sau bản sửa `e1706c1` ở bước 251 trên màn hình 1366×768. Khi xoay 140° và 142°, nghiêng 30°, thu phóng 100%, mái ga đã hạ xuống để lộ Keneji và vùng nứt tím. [Ảnh kiểm tra và cách tái hiện](docs/anh-27/README.md)
  - [x] Đo bóng 2048 và 1024 trên bản đã ghép #27, bốn cặp luân phiên thứ tự cho mỗi bộ kết xuất. Ở 1366×768, p95 khoảng khung giảm 11–30% trên SwiftShader. Iris Xe D3D11 đạt trung vị 16,7 ms ở cả hai mức. [Số liệu và ảnh bóng cùng tick](docs/kiem-tra-28/README.md#bóng-varkha-trên-bản-tích-hợp)
  - [x] [#26](https://github.com/bwv-kien-lmt/rougelike_project/issues/26) Thêm phản hồi va chạm cho đòn bổ thứ ba, Dash Strike và lúc đáp sau cú lao. Điều chỉnh camera và HUD, giữ nguyên thời điểm ra đòn, né và hủy chiêu. [PR #31](https://github.com/bwv-kien-lmt/rougelike_project/pull/31)
  - [x] Astra đã duyệt lại [PR #32](https://github.com/bwv-kien-lmt/rougelike_project/pull/32) và [PR #31](https://github.com/bwv-kien-lmt/rougelike_project/pull/31) sau khi ghép. Trong mô phỏng đứng yên ném búa sát chân mỗi bước, Keneji thua khi Varkha còn 1.259 HP. Kịch bản né phản công từ 0 năng lượng thắng sau 54,9 giây và còn 8 HP.
  - [x] [#28](https://github.com/bwv-kien-lmt/rougelike_project/issues/28) Xóa cảnh báo “Vết nứt đang bùng” khi vòng cuối biến mất ở tick 345 pha 1 hoặc tick 392 khi vỡ giáp ở tick 1. Kiểm tra sát thương của vòng cuối, nổ trễ và báo đòn ở các vùng đang hoạt động.
  - [x] Kiểm tra HUD và vòng đáp tại Z = 1,19 khi chạm rào. Hướng lao ra xa dùng được. Hướng vào rào hoặc rê ra ngoài sân ẩn vòng đáp, đổi lời nhắc và giữ năng lượng khi thả.
  - [x] Kiểm tra chuyển pha khi bật giảm chuyển động. Lõi mở theo vỡ giáp, sao và cổng đứng yên. Vùng báo vẫn xuất hiện và tắt theo nhịp trận.
  - [x] Mở đủ năm chế độ trên bản đóng gói ở 1366×768 và 1280×820 qua địa chỉ LAN của cùng máy. Thử ném, thu, Dash, tạm dừng và đặt lại. Kịch bản đứng yên thua Varkha hiện nút **Tái đấu** và vào lại với 100 HP, 70 năng lượng.
  - [x] [#28](https://github.com/bwv-kien-lmt/rougelike_project/issues/28) Đo FPS, thời gian từ phím tới gửi lệnh vẽ và JS Heap qua năm lượt cho mỗi cấu hình. Ghi riêng SwiftShader và Iris Xe. Tái sử dụng hình học và vật liệu giữa các mô hình Mjölnir. [Phép đo và giới hạn](docs/kiem-tra-28/README.md)
  - [x] [#24](https://github.com/bwv-kien-lmt/rougelike_project/issues/24) Tích hợp 12 ca chiến đấu và 11 ca quỹ đạo vào `npm test`, gồm hai trường hợp tiếp xúc bãi điện ở đầu và cuối cú húc (tick 49–50 và 78–79). Hoàn thành [thiết kế bản lưu](SAVE-DESIGN.md). [PR #30](https://github.com/bwv-kien-lmt/rougelike_project/pull/30)
  - [x] [#28](https://github.com/bwv-kien-lmt/rougelike_project/issues/28) Khóa trực tiếp khai báo kiểu Node và kiểm tra riêng toàn bộ tệp kiểm thử qua `npm run test:types` sau `npm ci`. Chạy lại `npm test` (50/50) và bản build.
  - [x] GPT-6.3-Astra đã duyệt `3a74be4` của [PR #34](https://github.com/bwv-kien-lmt/rougelike_project/pull/34). Đã ghép vào `main` tại [`a526ce0`](https://github.com/bwv-kien-lmt/rougelike_project/commit/a526ce07b1779d739388100fa76ba23df8122d59) và đóng #28.

**Theo dõi sau bàn giao Phase 1.5**

- [ ] Lấy phản hồi người chơi về độ khó của Varkha, camera, hoạt ảnh, HUD và hiệu ứng trúng đòn, choáng hoặc nhiễm điện.
- [ ] Chơi phiên dài trên trình duyệt có giao diện và PC cấu hình thấp khác. Đo độ trễ đến màn hình thật và theo dõi bộ nhớ JavaScript sau khi thu gom rác.
- [ ] Kiểm tra kết nối từ thiết bị thứ hai khi chủ dự án yêu cầu mở lại LAN.

## Các phase tiếp theo

- [ ] **Phase 2 — Chơi trọn một lượt qua nhiều phòng**
  - [x] **2A** — Nối Trạm tiền tiêu và Khu phong tỏa qua Sinh lực hoặc Bước sấm. Chỉ nhận thưởng một lần. Trạng thái lượt ở trong bộ nhớ.
  - [x] **2A** — Nạp 70 năng lượng, trả búa về tay và hồi đủ Dash khi sang phòng. Võ đài 1B giữ năng lượng giữa các đợt trong cùng phòng.
  - [x] **2A** — Xem kết quả thắng hoặc thua, bắt đầu lượt mới và tải lại về phòng 1. Kiểm thử cả sáu chế độ trên Chromium. [Báo cáo #42](docs/kiem-tra-42/README.md)
  - [ ] **2B** — Hoàn thiện một khu có nhiều bố cục phòng, điểm nghỉ, 4 loại quái thường, 1 tinh anh và 1 boss hai giai đoạn.
  - [ ] Thử một phòng mang dấu ấn hậu tận thế với mặt đường nứt, vạch sơn cũ, mảnh vỡ ở rìa sân và dấu tích cổng không gian. Giữ rõ đường đạn, vệt báo đòn và lối né.
  - [ ] Nâng cấp tạo hình Keneji, Mjölnir, giáp và chân côn trùng. Phân biệt Húc Giáp và Gai Nhãn qua dáng đứng và động tác chuẩn bị tấn công từ góc nhìn trên cao.

- [ ] **Phase 3 — Tích lũy sức mạnh và mở vũ khí thứ hai**
  - [ ] Trao tài nguyên sau mỗi lượt có giao chiến, kể cả khi thua. Cho phép mua nâng cấp vĩnh viễn tại căn cứ.
  - [ ] Mở khóa thần binh thứ hai với cách đánh và giữ khoảng cách khác Mjölnir.
  - [ ] Tự lưu số dư nguyên liệu và cấp nâng cấp đã mua bằng `localStorage`. Khi có mở khóa vũ khí, lưu thêm mã vũ khí đã mở. Kiểm tra nhận thưởng, mua nâng cấp, thua trận, tải lại và lỗi ghi theo [thiết kế chơi đơn](SAVE-DESIGN.md).

- [ ] **Phase 4 — Đa dạng lối chơi bằng boon**
  - [ ] Thử 12 boon thuộc 3 hệ Sét, Gió và Lửa. Mỗi lần nhận thưởng cho người chơi chọn 1 trong 3.
  - [ ] Bổ sung tương tác nguyên tố và boon hồi năng lượng trong phòng. Mặc định năng lượng vẫn không tự hồi.
  - [ ] Xác nhận mỗi vũ khí có ít nhất hai lối chơi khác biệt và boon của lượt cũ được xóa khi bắt đầu lượt mới.

- [ ] **Phase 5 — Phát hành demo web**
  - [ ] Hoàn thiện menu, chọn vũ khí, nâng cấp, cài đặt, hình ảnh và âm thanh.
  - [ ] Tối ưu tải tài nguyên theo khu vực, nén và lưu đệm tệp. Đo hiệu năng với mục tiêu 60 FPS trên PC mục tiêu.
  - [ ] Đóng gói bản web chơi đơn kèm tài nguyên trên máy. Ngắt Internet trước khi mở game, chơi thử cả hai vũ khí và mở lại để kiểm tra tiến độ. Đo thời lượng một lượt thắng, hướng tới 10–15 phút.

## Sau demo

- [ ] **Phase 6 — Nhiệm vụ ẩn và biến thể vũ khí**
  - [ ] Thử một nhiệm vụ ẩn mở khóa biến thể làm thay đổi bộ đòn của vũ khí.
  - [ ] Thêm boon hiếm và boon đôi. Kiểm tra điều kiện kích hoạt và cân bằng các tổ hợp mạnh.

- [ ] **Phase 7 — Mở rộng thế giới và hoàn thiện cốt truyện**
  - [ ] Mở rộng từng khu vực, nhóm quái, tinh anh và boss. Hướng đến 6 thần binh, mỗi loại có 4 dạng gồm 1 dạng ẩn.
  - [ ] Phát triển NPC, hội thoại và hành trình của Keneji từ khi được Thor hồi sinh đến trận chiến với DomoGon để giành lại viên đá thời gian.

**Hạ tầng tùy nhu cầu sau demo.** Cân nhắc backend và PostgreSQL khi cần tài khoản, đồng bộ bản lưu giữa các thiết bị hoặc bảng xếp hạng trực tuyến.

[Kế hoạch tổng thể](KE-HOACH-ROGUELITE-WEB.md) · [Chi tiết Phase 1](PHASE-01-PARTS.md) · [Hướng dẫn chơi](HUONG-DAN-CHOI.md)
