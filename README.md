# Keneji

Game hành động roguelite 3D trên trình duyệt PC. Keneji dùng Mjölnir để vượt qua những cổng không gian trên Trái Đất sau cuộc xâm lăng.

## Bàn giao Phase 1.5

Đã tích hợp [7/7 phần](CHECKLIST-PHASE.md) vào `main` qua [PR #22](https://github.com/bwv-kien-lmt/rougelike_project/pull/22) và các PR #29–34. GPT-6.3-Astra đã duyệt bản cuối `3a74be4` của [PR #34](https://github.com/bwv-kien-lmt/rougelike_project/pull/34). Bản đã ghép `a526ce0` vượt qua kiểm tra kiểu, 50/50 kiểm thử và bước đóng gói.

Để thử riêng Varkha, chạy `npm run dev` rồi thêm `?encounter=boss` vào địa chỉ cục bộ. Dùng `?encounter=boss&bong=nhe` để giảm độ phân giải bóng từ 2048 xuống 1024. Xem [hướng dẫn chơi](HUONG-DAN-CHOI.md) và [ảnh hai pha](docs/anh-27/README.md).

Trong năm lượt đo với bóng mặc định, Chromium chạy ẩn trên Intel Iris Xe đạt khoảng 58–60 FPS ở khung trình duyệt 1366×768. Bóng nhẹ giảm 11–30% thời gian khung hình p95 trên SwiftShader. Chưa thấy mức cải thiện ổn định trên Iris Xe. Cần theo dõi bộ nhớ trong phiên chơi dài và lấy phản hồi người chơi về độ khó. Xem [phương pháp đo và giới hạn](docs/kiem-tra-28/README.md).

## Bàn giao Phase 2A

Chọn **Hành trình 2A** trong bảng **Chế độ** ở bất kỳ trang nào hoặc mở `?encounter=run`. Dọn **Trạm tiền tiêu**, chọn **Sinh lực** hoặc **Bước sấm**, rồi bắt đầu phòng **Khu phong tỏa** ngay trên trang đó. Thanh trên sân hiện phòng, thưởng và tiến độ. HUD dưới sân hiện HP hiện tại/tối đa, từng lượt Dash và năng lượng. Khi đang đấu, `Esc` tạm dừng hoặc tiếp tục. Mất tiêu điểm tự dừng và bạn chủ động tiếp tục khi quay lại. `R` hoặc **Lượt mới** quay về màn giới thiệu phòng 1 với chỉ số ban đầu. Xem [hướng dẫn chơi Hành trình](HUONG-DAN-CHOI.md#hành-trình-2a--qua-hai-phòng) và [kế hoạch Phase 2A](PHASE-02A.md).

Lượt chơi chỉ tồn tại trong bộ nhớ. Tự lưu nguyên liệu và nâng cấp vĩnh viễn thuộc [Phase 3](SAVE-DESIGN.md).

Xem [báo cáo #42 và ảnh HUD](docs/kiem-tra-42/README.md) để tái chạy bản đóng gói trên Chromium. Phase 2B phụ trách mở rộng khu vực, điểm nghỉ và đội hình quái.

## Phase 1.5 · Cân bằng Mjölnir

Lượt chơi thử Phase 1 đánh giá tốt cách nối combo với Dash, nhịp chiến đấu, điều khiển và cách quái ngắm. [#21](https://github.com/bwv-kien-lmt/rougelike_project/issues/21) tập trung vào ném và thu Mjölnir bằng chuột phải. Lượt đi gây 28 sát thương, lượt về gây 14. Mỗi chiều chỉ trúng một lần trên từng mục tiêu. Tận dụng bãi điện để ngắt Húc Giáp lúc lấy đà, rồi chuẩn bị né cú húc tiếp theo trong lúc bãi còn tồn tại.

### #23 · Điểm đáp khi lao theo búa

Giữ chuột trái khi cầm búa để xem đường lao và hai vòng đáp, rồi thả trên mặt sân. Cả dự báo và cú lao dùng cùng phép quét theo bán kính Keneji. Cú lao dừng ở vật cản đầu tiên, tối đa 8 m và trong biên sân. Nếu không có chỗ để lao, vòng đáp ẩn và lần thả giữ nguyên năng lượng. Trong trận Húc Giáp, từ vị trí đầu `(0, 0)` ngắm `(0, 7)` để thấy Keneji đáp trước rào gỗ ở `Z ≈ 1,19`. [Issue #23](https://github.com/bwv-kien-lmt/rougelike_project/issues/23)

Đường lao khóa lúc thả chuột, kể cả khi Húc Giáp phá rào sau đó. Các vòng sát thương có thể phủ qua vật cản.

### #25 · Varkha, Mẫu Chúa Khe Nứt

Chọn **Varkha · Trận trùm** trong bảng **Chế độ** hoặc mở `?encounter=boss`. Keneji có 100 HP và 70 năng lượng. Varkha có 1.650 HP, vỡ giáp ở mốc 50% và thêm đòn nổ trễ sau cú húc. Đọc vùng báo trên sân để né húc, vết nứt và sóng chấn động, rồi phản công khi lõi mở. `Esc` tạm dừng, `R` quay về màn giới thiệu, **Tái đấu** bắt đầu ngay một trận mới sau khi thắng hoặc thua. Xem [hướng dẫn trận Varkha](HUONG-DAN-CHOI.md#trận-varkha-mẫu-chúa-khe-nứt).

Búa bay có thể gây sát thương cho Varkha hai lần liên tiếp, đủ cho một lượt đi và một lượt về. Hạn mức hồi một lần mỗi 0,32 giây mô phỏng, tích tối đa hai lần và nạp đầy khi tái đấu. Lúc hết hạn mức, búa vẫn ném và thu được. Lõi mở vẫn tăng sát thương cho những lượt trúng còn hạn mức.

### #26 · Va chạm Mjölnir, camera và HUD chiến đấu

Đòn bổ thứ ba có vệt búa dọc, tia cam và bụi tại điểm trúng. Dash Strike có tia tím và hai vòng đứt đoạn tại chỗ va chạm. Cú lao để lại tia điện tỏa ở điểm đáp và tia xanh trên từng mục tiêu chịu sát thương. Dấu vàng báo choáng. Viền xanh báo nhiễm điện, kèm một nhịp tia cho mỗi lần trừ máu. Khi Keneji bị thương, giáp sáng đỏ và HUD hiện lượng HP vừa mất.

Ở 1366×768, hàng dưới sân gom máu, Dash, năng lượng và báo đòn. Góc mặc định xoay 22°, nghiêng 55° và chừa khoảng trên cho đầu búa. Camera đứng yên khi trúng đòn. Các thanh trượt vẫn dùng để chỉnh góc và thu phóng. Bật **Giảm chuyển động** trong hệ điều hành để ẩn vệt búa, vệt Dash và bụi mới, đồng thời giữ tín hiệu trúng đòn và báo nguy.

Trong sân tập 1A, đi tới gần một đích và chạm trái ba lần để thử đòn bổ. Nhấn Space rồi chạm trái khi HUD báo **Chạm trái để đập** để thử Dash Strike. Đặt lại sân, ngắm đích, giữ rồi thả chuột trái để xem cú đáp và hai nhịp điện. HUD báo đòn ưu tiên tín hiệu khẩn nhất. Các mode có thể truyền thêm cảnh báo qua tham số `extraWarning` của `combatHud.update`. Hiệu ứng dùng vùng va chạm 2D của mô phỏng để đặt điểm trúng, với độ cao theo nhóm mục tiêu. Chưa có số đo hiệu năng trên máy cấu hình thấp.

**Tích hợp với #23 và #25.** Trong trận Varkha, máu Keneji chỉ còn ở ô **Máu Keneji** dưới sân. Thanh trên sân dành cho Varkha, gồm tên, đòn đang ra, HP và pha trên một hàng cùng vạch vỡ giáp, nên sân cao hơn ở 1366×768 và 1280×820. Ô **Báo đòn** đọc vùng báo của Varkha: vàng khi lấy đà húc còn ngắt được, đỏ khi đã khóa hướng, khi vết nứt, sóng chấn động hoặc vòng nổ trễ sắp tới và khi đòn đang diễn ra. Varkha trúng đòn có tia và vệt ở ngang thân, chớp sáng khi trúng trực tiếp, vòng xanh dưới chân khi nhiễm điện và dấu vàng khi bị ngắt đòn hoặc vỡ giáp. Khi bật giảm chuyển động, Varkha không rung và dấu choáng đứng yên.

Khi giữ chuột trái, HUD Mjölnir dùng cùng quyết định `getSpecialAim` với vòng đáp và cú lao ở mọi chế độ. HUD hiện **Cần 35 năng lượng để lao**, **Rê chuột lên sân để chọn điểm đáp** hoặc **Vật cản chặn đường lao · Đổi hướng**, và chỉ hiện **Thả trái để lao** khi vòng đáp đang hiện. Trong trận Gai Nhãn, từ vị trí đầu ngắm `X 2 · Z -8` qua tường che rồi thả để đáp sát tường. Giữ lại cùng hướng để thấy vòng đáp ẩn, HUD báo bị chặn và năng lượng giữ 35.

### #27 · Tạo hình Varkha và Giao lộ Khe Nứt

Mở **Varkha · Trận trùm** hoặc `?encounter=boss` để vào Giao lộ Khe Nứt. Vạch vàng mảnh đánh dấu biên sân. Ngoài biên có phế tích thành phố, lối ga gãy và cổng không gian. Varkha có sáu chân khớp, hai lưỡi hái và nhiều lớp giáp. Khi sang pha 2, giáp tách để lộ lõi hồng. Lõi chuyển xanh lúc có thể phản công sau sóng chấn động.

Mô hình đọc tư thế và thời điểm từ `BossPose`, còn vùng báo lấy từ `BossEntity.telegraphs` theo tọa độ thế giới. Khi hạ hoặc xoay camera, cảnh rìa tiền cảnh hạ theo độ vươn của nó trên mặt sân để giữ rõ Keneji và vùng báo. Bật **Giảm chuyển động** để dừng nhịp thân, xoay lõi, sao choáng và chuyển động ở cổng. Tư thế ra đòn và vùng báo vẫn theo nhịp trận. [Mô hình Varkha](src/view/varkha.ts) · [Giao lộ](src/view/varkha-arena.ts)

[Pha 1](docs/anh-27/pha-1-huc.jpg) · [Vỡ giáp dàn dựng](docs/anh-27/pha-2-vo-giap.jpg) · [Nổ trễ dàn dựng](docs/anh-27/pha-2-no-tre.jpg) · [Lõi mở dàn dựng](docs/anh-27/pha-2-loi-mo.jpg) · [So sánh góc camera thấp](docs/anh-27/README.md#tái-hiện-mái-ga-che-keneji-và-vết-nứt) · [Kiểm chứng và số đo kết xuất phần mềm](docs/anh-27/README.md)

### #28 · Kiểm chứng tích hợp và hiệu năng

HUD xóa cảnh báo vết nứt ngay khi vòng cuối hết. Keneji có thể lao ra xa khi đứng đúng mép tiếp xúc với rào. Mjölnir dùng chung hình học và vật liệu giữa mô hình cầm tay, lúc bay và vệt lao. Mở `?encounter=boss&bong=nhe` để dùng bóng 1024 trong trận Varkha. Trong bốn cặp đo Chromium SwiftShader, tùy chọn này giảm p95 khoảng khung 11–30% ở 1366×768. Lượt chơi tự động trên Iris Xe đạt 58,07–60,04 FPS ở bóng 2048 trong Chromium headless. Còn chờ chơi dài trên các cấu hình PC khác và kiểm tra LAN từ thiết bị thứ hai.

Chạy `npm run test:types` để kiểm tra kiểu nghiêm ngặt cho toàn bộ `tests/*.test.ts` với khai báo Node được khóa trực tiếp. Chạy `npm test` để thực thi các ca. [Số đo, cách chạy lại và giới hạn](docs/kiem-tra-28/README.md) · [Checklist Phase 1.5](CHECKLIST-PHASE.md)

## Phase 1.5 · Kiểm thử chiến đấu và thiết kế bản lưu (#24)

Chạy `npm ci` rồi `npm test` tại thư mục dự án với Node.js 20.19.x hoặc 22.12 trở lên. Trong PowerShell có thể dùng `npm.cmd ci` và `npm.cmd test`. Bộ kiểm thử chạy mô phỏng 60 Hz bằng Node mà không cần trình duyệt, Vite đang chạy hay GPU.

Bộ kiểm thử tại mốc bàn giao Phase 1.5 có 50 ca. `tests/aim.test.ts` có 12 ca về đường ngắm, điểm đáp, vật cản, tầm lao và biên sân. `tests/combat.test.ts` có 12 ca của #24, gồm hai biên Húc Giáp chạm bãi điện ở tick 49–50 và 78–79, nhịp hồi thế tới tick 133, sát thương ném/thu, Dash, combo, năng lượng và chơi lại/chuyển đợt. `tests/boss.test.ts` có 11 ca của #25, kiểm tra vùng báo, chuyển pha, ngắt đòn, đặt lại trận, giới hạn sát thương búa bay, thua khi đứng yên ném búa và thắng khi dùng hết năng lượng. `tests/impact.test.ts` có 5 ca của #26 về điểm trúng, miễn nhiễm, combo, Dash Strike, nhịp điện và camera. `tests/integration.test.ts` có 6 ca về lời nhắc lao, vùng báo Varkha, vòng nứt cuối mỗi pha, hiệu ứng trúng trên thân Varkha và tài nguyên dùng chung của Mjölnir. `tests/varkha-view.test.ts` có 2 ca về chân khớp, giải phóng mô hình khi tái đấu, vòng nhiễm điện và dấu sao khi choáng hoặc vỡ giáp. `tests/varkha-arena.test.ts` có 2 ca kiểm tra mái ga ở góc thấp và chiều cao cảnh khi đổi góc rồi quay về mặc định.

Để thêm ca, đặt tệp `*.test.ts` trực tiếp trong `tests/`, dùng `node:test`, `node:assert/strict` và import mô-đun TypeScript thật. Gửi lệnh trước tick muốn nhận lệnh rồi gọi `simulation.step()`. Chạy một tệp bằng `node --import tsx --test tests/combat.test.ts`.

Các ca chạy bằng Node chủ yếu xác nhận trạng thái mô phỏng và dữ liệu view. Xem phần kiểm thử Phase 2A bên dưới để thử HUD và thao tác trong Chromium. [Thiết kế bản lưu](SAVE-DESIGN.md) đã được thu gọn theo mục tiêu chơi đơn.

## Kiểm thử Phase 2A

Tám ca bổ sung đầu tiên của Phase 2A nằm trong `tests/run.test.ts`.

1. Sinh lực đưa 48/100 HP thành 73/125 HP, giữ hai Dash đến khi thắng.
2. Bước sấm cho ba Dash và giữ nguyên 48/100 HP đến lúc bắt đầu phòng 2.
3. Thao tác sai trạng thái, thưởng lạ và HP không hợp lệ giữ nguyên trạng thái.
4. Đã nhận thưởng trước khi giao diện có thể gọi lại, kể cả gọi lồng hoặc bấm hai lần.
5. Chọn từ lượt cũ bị chặn khi lượt mới đã mở lựa chọn.
6. Bị hạ khi dọn quái cuối vẫn tính thua ở cả hai phòng.
7. Đặt lại sau khi thua hoặc thắng trả về phòng 1 với chỉ số ban đầu.
8. Mỗi bộ điều khiển có vòng đời riêng và bản chụp chỉ đọc.

`tests/run-combat.test.ts` kiểm tra cả hai đội hình ở phòng 2, đạn đã bắn, ưu tiên tính thua, dừng chiến đấu khi chốt kết quả, dọn trạng thái khi reset, nhịp mở đòn và lượt Dash thứ ba. `tests/run-gates.test.ts` kiểm tra vị trí cổng, ray chọn khi xoay camera, giảm chuyển động và trang trí mặt sân. `npm test` tự tìm các tệp `tests/*.test.ts` hiện có.

Chạy `node scripts/kiem-tra-hanh-trinh.mjs` với Playwright và Chromium đã cài. Nếu Playwright ở ngoài dự án, đặt `PLAYWRIGHT_41` thành đường dẫn thư mục gói. Bộ thử đóng gói trang game trong bộ nhớ, tự mở và đóng máy chủ tại cổng ngẫu nhiên trên `127.0.0.1`. Ở 1366×768 và 1280×820, bộ thử dùng đầu dò để dàn dựng tick cuối phòng, HP và năng lượng, rồi dùng thao tác Chromium để kiểm tra cả hai cổng, tiêu điểm, tạm dừng, mất tiêu điểm, kết quả và chơi lại ngay trên trang. Năm chế độ cũ được kiểm tra qua luồng mở, tạm dừng, tiếp tục và đặt lại.

Tám ca hồi quy thử nhấp đúp đúng giữa nút **Bắt đầu phòng** và giữ nhấp thứ hai 245 ms, ở cả hai phòng và hai kích thước. Trên bản `35c2a82`, lần nhấn thứ hai đến sân và ra đòn cận chiến hoặc kích hoạt cú lao làm năng lượng giảm từ 70 xuống 35. Bộ thử gửi thao tác thật bằng Chromium và điều khiển tick mô phỏng để ghi đúng lúc nhận lệnh. Sau khi sửa, Keneji giữ 70 năng lượng, không vung búa, xoay búa hay lao. Một nhấp trái mới ngay tại điểm đó vẫn đánh được, nhấp đúp độc lập trên sân nối đủ hai đòn và nhấp phải vẫn gửi lệnh ném búa.

`scripts/kiem-tra-2a.mjs` chạy bản `dist` theo nhịp trình duyệt. Kịch bản diệt quái phòng 1 bằng chuột và bàn phím Chromium ở cả hai nhánh, thử kết quả phòng 2, kiểm tra lần nhấn **Bắt đầu** lặp, giữ Space xuyên qua màn chọn và đo tài nguyên qua tám lần đổi phòng. Báo cáo ghi riêng các ca dàn dựng từ #40 và #41. [Lệnh tái hiện và kết quả](docs/kiem-tra-42/README.md)

Ở năm chế độ cũ, bài thử ném và thu búa kết thúc trước khi nhấn `R` để thử Dash từ 100 HP, 70 năng lượng và 2/2 lượt. Trong Võ đài, bài thử bắt đầu lại đợt 1 rồi kiểm tra HUD chuyển từ 2/2 sang 1/2. Tùy chọn `--thu-dash-vo-dai` đạt 6/6 ca với độ trễ 200, 275 và 350 ms trên hai kích thước. Hai lượt `dist` đầy đủ đều đạt 5/5 ca. [Kết quả tái hiện và chạy lại](docs/kiem-tra-42/README.md#kiểm-thử-dash-trong-võ-đài)

HUD Mjölnir hiện **Chọn cổng để tiếp tục** ở màn chọn và **Lượt đã kết thúc** ở màn kết quả. Bộ thử #41 xác nhận lời nhắc khi búa còn dưới đất, chuột phải tại cổng và thao tác thu búa trong trận. Có thể cài Playwright 1.64.1 cùng Chromium vào thư mục tạm hoặc dùng bản cài sẵn tương ứng. [Lệnh cài ngoài dự án và cách chạy](docs/kiem-tra-42/README.md#tái-hiện)

## Phase 1 · Bản thử chiến đấu

**10/10 phần đã tích hợp, gồm #1–#10.** Sân tập 1A vẫn là chế độ mặc định với combo ba đòn, Dash Strike và ba đích tập. Ném, thu Mjölnir, bãi điện, lao theo búa với năng lượng 70/70 và phản ứng khi trúng đòn dùng chung ở mọi chế độ. Húc Giáp và Gai Nhãn có trận thử riêng. Phần #10 ghép cả hai vào [võ đài 1B](http://localhost:5173/?encounter=arena) gồm ba đợt trong một phòng, có màn mở đầu từng đợt, tạm dừng, chơi lại đợt, thắng thua và chơi lại từ đầu.

| Issue | Phần việc | Phụ trách | Tiến độ |
| --- | --- | --- | --- |
| [#1](https://github.com/bwv-kien-lmt/rougelike_project/issues/1) | Khởi tạo sân 3D và giao diện chung cho các module | Sol A | Hoàn thành |
| [#2](https://github.com/bwv-kien-lmt/rougelike_project/issues/2) | Điều khiển Keneji và hai lượt Dash | Sol B | Hoàn thành |
| [#3](https://github.com/bwv-kien-lmt/rougelike_project/issues/3) | Combo ba đòn và Dash Strike | Sol C | Hoàn thành |
| [#4](https://github.com/bwv-kien-lmt/rougelike_project/issues/4) | Đích tập và xử lý sát thương, choáng | Sol D | Hoàn thành |
| [#5](https://github.com/bwv-kien-lmt/rougelike_project/issues/5) | Bàn giao 1A với hình ảnh Keneji và sân tập | Sol E | Hoàn thành |
| [#6](https://github.com/bwv-kien-lmt/rougelike_project/issues/6) | Ném, bẻ hướng thu Mjölnir và bãi điện | Sol C | Hoàn thành |
| [#7](https://github.com/bwv-kien-lmt/rougelike_project/issues/7) | Lao theo búa, trường điện và phản ứng khi trúng đòn | Sol B | Hoàn thành |
| [#8](https://github.com/bwv-kien-lmt/rougelike_project/issues/8) | Húc Giáp, tường cứng và vật cản yếu | Sol D | Hoàn thành |
| [#9](https://github.com/bwv-kien-lmt/rougelike_project/issues/9) | Gai Nhãn và loạt ba viên đạn nhẹ | Sol E | Hoàn thành |
| [#10](https://github.com/bwv-kien-lmt/rougelike_project/issues/10) | Tích hợp ba đợt chiến đấu và bàn giao Phase 1 | Sol A | Hoàn thành |

## Nhật ký bàn giao

- 24/12/2026 · Phần #1 đưa sân tập và hợp đồng module vào Phase 1. #2 và #4 có thể triển khai song song từ nền này.
- 24/12/2026 · Phần #4 dùng nền #1 để đặt hai đích cạnh nhau và một đích đứng xa. Mở sân để xem ba đích và thanh máu, nhấn `R` hoặc **Đặt lại sân** để khôi phục cả ba. Đích hồi đầy máu sau 2 giây mô phỏng kể từ khi cạn máu.
- Phần #2 đưa hình mẫu Keneji, điều khiển và Dash vào sân. Đầu vào chuột và sự kiện Dash của phần này được #3 dùng để ra đòn.
- Phần #3 nối điều khiển từ #2 với xử lý trúng đích của #4, gồm cả tiếp xúc đúng biên vùng đánh. Ba đòn và Dash Strike có dấu vùng tác động riêng trên sân. Mô hình Keneji, búa và hoạt ảnh hoàn chỉnh thuộc #5. Lượt triển khai #3 chưa chạy kiểm thử hoặc chơi thử trong trình duyệt.
- Phần #5 hoàn thiện sân tập 1A với Keneji bọc giáp, đầu búa phát sáng, phế tích quanh mép sân và các đích có dấu trúng, dấu choáng và thanh máu. Bản bàn giao ghi cách tái hiện Dash Strike và hủy đòn. Chưa có số đo hiệu năng hoặc phản hồi chơi thử của chủ dự án. [PR #15](https://github.com/bwv-kien-lmt/rougelike_project/pull/15)
- Phần #6 thêm búa hiện trên sân, sát thương riêng cho từng chiều bay và bãi điện dùng chung đồng hồ với mô phỏng. Khi búa rời tay, HUD báo lượt bay hoặc nhắc thu búa. Gợi ý Dash Strike dựa trên bước nhận lệnh kế tiếp. Lượt triển khai chưa chơi thử trong trình duyệt. [Issue #6](https://github.com/bwv-kien-lmt/rougelike_project/issues/6)
- Phần #8 mở trận thử một Húc Giáp với rào gỗ và tường bê tông. Ghép ném và thu Mjölnir từ #6 để bãi điện có thể ngắt lúc quái lấy đà và làm chậm nó khi chạm vùng. HUD nhắc thu búa sau khi tiếp tục trận. [PR #18](https://github.com/bwv-kien-lmt/rougelike_project/pull/18)
- Phần #7 thêm cú lao theo búa với đường ngắm, vòng đáp và vệt hình nêm, trường điện khi đáp và vòng cam báo nhiễm điện trên đích tập và Húc Giáp. HUD Mjölnir có thanh năng lượng 70/70. Cú húc của Húc Giáp làm Keneji khựng và ngắt đánh thường hoặc lúc xoay búa. Khi đã lao, Keneji nhận 30% sát thương và không bị ngắt. Lượt triển khai đã chạy `tsc` và `vite build`, chưa chơi thử trong trình duyệt. [PR #19](https://github.com/bwv-kien-lmt/rougelike_project/pull/19)
- Phần #9 mở trận thử Gai Nhãn với một quái 60 HP và một tường bê tông. Gai Nhãn ngắm, khóa hướng rồi bắn loạt ba viên 6 sát thương, đạn bị tường cứng chặn. Quái nhận combo, Dash Strike, hai chiều bay của Mjölnir, bãi điện, cú lao theo búa và nhiễm điện qua bộ nhận sát thương chung của #8. Đạn trúng Keneji nhân hệ số sát thương nhận vào của #7. Lượt triển khai đã chạy `tsc`, `vite build` và mô phỏng không giao diện, chưa chơi thử trong trình duyệt. [PR #16](https://github.com/bwv-kien-lmt/rougelike_project/pull/16)
- Phần #10 mở võ đài 1B tại `?encounter=arena`. Ba đợt dùng chung một phòng với rào gỗ, tường bê tông và hai trụ bê tông. Năng lượng chỉ nạp đầy khi vào phòng, giữ nguyên qua các đợt. Mỗi đợt có màn mở đầu và nút **Bắt đầu đợt**, dọn xong thì dừng ở màn **Đã qua đợt** trước khi sang đợt kế. Phần này cũng dừng cú ném Mjölnir ở tường bê tông, cắt phần còn lại của loạt đạn khi Gai Nhãn bị choáng, giới hạn thời gian Gai Nhãn lùi khi bị áp sát, giữ thanh máu Húc Giáp không xoay theo thân và đưa hai trận thử riêng về màn **Bắt đầu** sau khi nhấn `R`. Lượt triển khai đã chạy `tsc` và `vite build`, chưa chơi thử trong trình duyệt. [PR #20](https://github.com/bwv-kien-lmt/rougelike_project/pull/20)

Mỗi PR cập nhật phần việc tương ứng, cách trải nghiệm và giới hạn còn lại. GPT-6.3-Astra review trước khi điều phối merge.

## Tổng kết Phase 1

| Mốc | Phần | Chơi được | Còn mở |
| --- | --- | --- | --- |
| 1A · Sân tập | #1–#5 · [PR #15](https://github.com/bwv-kien-lmt/rougelike_project/pull/15) cho #5 | Di chuyển, hai lượt Dash hồi độc lập, combo 1–2–3, ngắt đòn 1–2 bằng Dash, Dash Strike, ba đích tập có máu, choáng và hồi sinh. Camera chỉnh được, tạm dừng khi mất tiêu điểm. | Chưa có giao diện nâng cấp Dash. Góc camera chờ ảnh tham khảo. |
| 1B · Trận thử | #6–#10 · [PR #18](https://github.com/bwv-kien-lmt/rougelike_project/pull/18), [#19](https://github.com/bwv-kien-lmt/rougelike_project/pull/19), [#16](https://github.com/bwv-kien-lmt/rougelike_project/pull/16) và [#20](https://github.com/bwv-kien-lmt/rougelike_project/pull/20) | Ném, thu và bẻ đường thu Mjölnir, bãi điện, lao theo búa với trường điện và nhiễm điện, năng lượng 70 → 35 → 0. Húc Giáp phá rào và choáng ở tường, Gai Nhãn bắn loạt ba viên. Võ đài ba đợt trong một phòng. | Xem giới hạn của võ đài bên dưới. |
| Phase 1 | 10/10 issue | Mở `npm run dev`, chọn chế độ ở bảng **Chế độ** bên phải hoặc dùng các liên kết trong README. | [Phase 1.5](#bàn-giao-phase-15) đã xử lý phản hồi chơi thử và bổ sung số đo hiệu năng. Âm thanh, boon và nâng cấp hồi năng lượng chưa có trong bản thử. |

**Phản hồi cần lấy từ chủ dự án.** Độ khó và nhịp của từng đợt, nhất là khoảng 0,5 giây giữa cú húc đầu và phát bắn đầu ở đợt 3. Quy tắc chơi lại đợt trả năng lượng về giá trị lúc bắt đầu đợt có ổn không. HP có nên giữ nguyên qua các đợt như hiện tại. Độ rõ của vệt húc, vệt ngắm và tín hiệu choáng, nhiễm điện khi có hai quái. Ảnh tham khảo cho góc camera cuối.

## Chạy sân tập

Cần Node.js 20.19 trở lên trong dòng 20, hoặc Node.js 22.12 trở lên, và trình duyệt máy tính hỗ trợ WebGL 2. Chạy tại thư mục repo.

```sh
npm ci
npm run dev
```

Mở `http://localhost:5173/` hoặc địa chỉ Vite in trong terminal. Với PowerShell có thể dùng `npm.cmd` thay cho `npm`. TypeScript, Vite và Three.js dùng phiên bản khóa trong `package-lock.json`. Sân được dựng từ hình học trong mã nguồn, nên trang chạy không cần tải tài nguyên hình ảnh hay âm thanh bên ngoài.

**Lần chơi đầu:** Từ vị trí xuất phát, rê chuột vào khoảng giữa hai đích đứng cạnh nhau. Nhấn `Space` khi đứng yên, rồi chạm nhanh chuột trái ngay khi Keneji dừng. Vòng tím cho biết vùng đập Dash Strike. Hai đích gần sẽ mất máu và hiện dấu choáng vàng. Chạm trái tiếp để thử lại đòn mở đầu.

- Dùng `WASD` để di chuyển theo hướng màn hình. Rê chuột trên mặt sân để đổi hướng nhìn của Keneji, di chuyển vòng ngắm xanh và đọc tọa độ XZ. Khi con trỏ ra ngoài mặt sân, vòng ngắm ẩn đi.
- Nhấn `Space` để Dash theo hướng di chuyển, hoặc theo hướng nhìn khi đứng yên. Keneji có vòng và vệt xanh ngọc khi lướt. HUD có thanh và thời gian hồi riêng cho từng lượt. Hai cú cách nhau ít nhất 0,5 giây. Mỗi lượt tự hồi sau 1,5 giây tính từ lúc dùng.
- Chạm nhanh chuột trái trên sân rồi nhả để đánh theo chuỗi 1–2–3. Đòn 1 quét ngang vùng cam, đòn 2 quét rộng ngược chiều trong vùng xanh, đòn 3 nhấc búa lên rồi bổ thẳng trong vùng đỏ. Sát thương thử lần lượt là 20, 25 và 35. Sân nhớ tối đa một lần chạm trong lúc đang vung. Nhấn `Space` để ngắt ngay đòn 1 hoặc 2. Với đòn 3, nhấn lại sau khi vùng đỏ tắt.
- Khi Dash vừa dừng, chạm nhanh chuột trái để kích hoạt Dash Strike. Bạn có 0,25 giây sau khi Dash kết thúc để bắt đầu nhấn. Vòng tím đánh dấu vùng đập, gây 20 sát thương và choáng 0,5 giây. Lần đánh tiếp theo trở về đòn 1.
- Giữ chuột trái từ 180 ms khi cầm búa để xoay búa. Keneji đi chậm, đường ngắm và hai vòng đáp hiện tới điểm đáp dự kiến, tối đa 8 m. Thả chuột trên sân để lao theo búa, tốn 35 năng lượng. Nhấn `Space` trong lúc xoay để hủy miễn phí. Cấu hình thử gây 40 sát thương và choáng 1 giây cho đích trên đường lao hoặc trong vòng trong, 20 sát thương cho đích ở rìa hoặc vành ngoài. Cả hai vùng nhiễm điện 2 giây, mỗi giây trừ 0,05% HP tối đa. Mỗi đích chỉ nhận vùng mạnh nhất trong một cú lao.
- HUD Mjölnir hiển thị năng lượng 70 → 35 → 0. Dưới 35, thả chuột sau khi giữ không lao và không mất điểm. Đánh thường, Dash, Dash Strike, ném và thu vẫn dùng được ở 0. Năng lượng không tự hồi trên sân tập, nhấn `R` để nạp lại.
- Bấm chuột phải để ném Mjölnir về điểm ngắm, tối đa 8 m. Trong các trận có tường bê tông, búa đáp tại tường nếu đường ném chạm tường. Chờ búa đáp và bấm phải lần nữa để gọi về. Đi bộ hoặc Dash khi búa đang về để bẻ đường bay. Hai thao tác không tốn năng lượng. Mỗi đích trúng đường bay chịu 28 sát thương ở lượt đi và 14 ở lượt về, tối đa một lần mỗi chiều.
- Khi búa rời tay, dùng `WASD` và `Space` để di chuyển hoặc né. Bãi điện xanh đứng yên đúng 3 giây mô phỏng kể từ lúc tạo. Trong thời gian đó vẫn ném, gây sát thương theo đường bay và thu búa bình thường. Bãi tiếp theo chỉ xuất hiện khi có lần đáp mới đúng lúc bãi cũ tắt hoặc muộn hơn. Búa đang nằm đất sẽ chờ thu về.
- Lần đầu mỗi mục tiêu chạm một bãi, kể cả khi đi vào sau lúc búa đáp, bãi gây choáng 0,35 giây và làm chậm đến khi mục tiêu rời bãi lần đầu hoặc bãi tắt. Quay lại cùng bãi không kích hoạt lại hiệu ứng. Một bãi mới có thể tác động lại. Bãi không trừ HP hay gây nhiễm điện.
- Dùng thanh **Xoay**, **Độ nghiêng**, **Thu phóng** để đổi góc nhìn trực giao. Nút **Đặt lại** trong mục Camera khôi phục góc ban đầu.
- Nhấn `Esc` để tạm dừng hoặc tiếp tục. Đổi tab hay chuyển sang cửa sổ khác sẽ dừng mô phỏng và hủy đầu vào đang giữ. Khi quay lại, nhấn **Tiếp tục** hoặc `Esc`.
- Nhấn `R` hoặc **Đặt lại sân** để đưa Keneji về giữa sân, đưa búa về tay, dọn bãi điện, nạp lại lượt né và năng lượng, khôi phục ba đích tập. Camera có nút đặt lại riêng.

Để mở bản đóng gói trên máy, chạy `npm run build`, rồi `npm run preview` và mở địa chỉ Vite in ra. Xem [hướng dẫn chơi](HUONG-DAN-CHOI.md) để thử camera và đặt lại các đích tập.

**Giới hạn sân tập.** Đích tập đứng yên nên có thể thấy choáng và sát thương. Để quan sát giảm tốc, va chạm vật cản, Keneji khựng khi trúng đòn nặng và giảm 70% sát thương khi lao, hãy mở trận Húc Giáp. Đích tập có 100 HP nên nhiễm điện chỉ trừ 0,05 HP mỗi lần. Chưa có chuyển phòng, năng lượng chỉ nạp lại khi đặt lại sân. Sân dùng cấu hình hai lượt Dash ban đầu và chưa có giao diện nâng cấp.

## Chơi thử Húc Giáp

Mở trận Húc Giáp bằng liên kết bên dưới hoặc thêm `?encounter=charger` vào địa chỉ Vite, rồi chọn **Bắt đầu**. Keneji có 100 HP, Húc Giáp có 120 HP và cú húc gây 20 sát thương nặng. Khi hướng húc chuyển từ vàng sang đỏ, né ngang để rào gỗ và tường bê tông nằm trên đường lao. Húc Giáp phá xuyên rào, dừng và choáng 1,2 giây khi chạm bê tông. Dash Strike có thể ngắt lúc lấy đà hoặc khóa hướng. Khi quái đang lao, Dash Strike vẫn gây sát thương và quái tiếp tục lao nếu còn máu. [Mở trận Húc Giáp](http://localhost:5173/?encounter=charger)

Bấm chuột phải để ném hoặc thu Mjölnir. Lần đầu Húc Giáp chạm bãi điện có thể ngắt lúc lấy đà hoặc khóa hướng. Lần chạm đầu khi đang lao chỉ làm chậm, kể cả khi cú húc kết thúc ngay sau đó. Húc Giáp cũng miễn choáng từ Dash Strike khi đang lao. `Esc` tạm dừng hoặc tiếp tục. `R` hoặc **Đặt lại sân** đưa búa về tay, dọn bãi điện, khôi phục Keneji, Húc Giáp và rào gỗ rồi quay về màn **Bắt đầu**. Địa chỉ gốc mở sân tập.

Giữ trái để xoay búa rồi thả để lao vào Húc Giáp. Vùng mạnh gây 40 sát thương và choáng 1 giây, trừ khi quái đang húc. Vùng yếu gây 20. Cả hai vùng nhiễm điện 2 lần, mỗi lần trừ 0,06 HP với 120 HP tối đa. Nếu cú húc trúng Keneji lúc đứng, đi hoặc xoay búa, Keneji mất 20 HP và khựng. Trúng khi đang lao chỉ mất 6 HP và vẫn tới điểm đáp. Trúng trong Dash không mất máu. Trận thử là một phòng nên năng lượng không hồi giữa chừng, `R` nạp lại.

## Chơi thử Gai Nhãn

Mở [trận Gai Nhãn](http://localhost:5173/?encounter=shooter) hoặc thêm `?encounter=shooter` vào địa chỉ Vite, rồi chọn **Bắt đầu**. Keneji có 100 HP, Gai Nhãn có 60 HP. Bảng **Gai Nhãn** hiện HP và trạng thái của quái. HP Keneji nằm dưới sân. Địa chỉ gốc mở sân tập.

- Vệt vàng bám theo Keneji khi Gai Nhãn ngắm. Khi vệt chuyển đỏ, đi ngang hoặc Dash để rời đường bắn. Ba viên cách nhau 0,2 giây và giữ cùng hướng. Mỗi viên gây 6 sát thương nhẹ, bị tường bê tông chặn và không làm Keneji khựng. Lướt xuyên đạn không mất máu, trúng khi đang lao theo búa chỉ mất 30%.
- Tận dụng 2,4 giây hồi thế sau viên thứ ba để áp sát. Lần đầu Gai Nhãn chạm bãi điện, choáng hủy lần ngắm đang chuẩn bị và đạn đã bắn vẫn bay tiếp. Giảm tốc kết thúc lần đầu nó ra khỏi bãi hoặc khi bãi tắt. Cú lao chuột trái trúng còn gây nhiễm điện 2 lần.
- `Esc` tạm dừng hoặc tiếp tục. `R` dựng lại trận với đầy HP, đầy năng lượng, đủ lượt Dash, sân sạch đạn và búa trên tay rồi quay về màn **Bắt đầu**. Trận là một phòng nên năng lượng không hồi giữa chừng.
- Choáng trong lúc đang bắn loạt ba viên hủy các viên chưa bắn, viên đã bay vẫn tiếp tục. Khi Keneji áp sát dưới 7,2 m, Gai Nhãn lùi tối đa 1,2 giây rồi ngắm bắn tại chỗ.

## Chiến đấu Hành trình 2A

**Trạm tiền tiêu** có một Húc Giáp, một Gai Nhãn, rào gỗ và tường bê tông. Hai khoảng sân tại X ±4,5 và Z −4 dành cho cổng thưởng. **Khu phong tỏa** đổi vị trí vật cản và giãn nhịp mở đòn theo đội hình. Sinh lực gặp hai Húc Giáp và một Gai Nhãn. Bước sấm gặp một Húc Giáp và hai Gai Nhãn.

`createRunCombat(getLoadout)` nhận hàm trả `{ room, reward, hp, maxHp, dashCapacity }` từ trạng thái lượt và trả `{ modules, result }`. Dùng toàn bộ `modules` theo thứ tự trả về cho mô phỏng, view và đầu vào. Mỗi `simulation.reset()` đọc cấu hình một lần, tạo Keneji với HP hiện tại và tối đa đã tính thưởng, rồi gọi `enterPlayerRoom` để nạp 70 năng lượng. Ví dụ, từ 48/100 HP, Sinh lực vào phòng 2 với 73/125 HP và hai lượt Dash. Bước sấm vào với 48/100 HP và ba lượt Dash. Mỗi lượt hồi sau 1,5 giây và hai cú Dash cách nhau ít nhất 0,5 giây như trước. Reset trả búa về tay và dọn đạn, bãi điện, vệt lao, combo, vật cản và thao tác chờ.

`result()` trả `'fighting'`, `'cleared'` hoặc `'defeat'`. Kết quả chốt vào cuối tick sau bước của Húc Giáp và Gai Nhãn. Keneji gục được tính là thua, kể cả khi hạ quái cuối cùng tick. Dọn phòng cần hạ hết quái và đợi đạn đã bắn bay hết. Búa có thể còn bay hoặc nằm đất lúc dọn xong. Sau khi chốt, các module chiến đấu ngừng nhận lệnh và chạy bước để những tick còn lại của `startFrameLoop` không phát sinh thêm sát thương. Vòng render vẫn nhận kết quả khi `state.paused` còn `false`.

Khi render nhận kết quả lần đầu, giao diện gọi `simulation.setPaused(true)` để hủy đầu vào đang giữ, `simulation.discardPending()` để bỏ cả mẫu đòn còn chờ, rồi đặt lại đồng hồ vòng lặp và chuyển kết quả cùng HP thực sang `run.finish`. Xóa điểm ngắm cũ và cập nhật màn chuyển phòng ngay cả khi mô phỏng đang dừng. Chỉ reset mô phỏng sau khi `run.choose` thành công, hoặc sau `run.reset()` khi chơi lại từ đầu. Vào phòng mới trong trạng thái tạm dừng rồi bỏ dừng khi `run.begin()` thành công.

`createPlayerModule()` tạo đầu vào riêng cho mỗi mô phỏng Hành trình. `createObstaclesModule` nhận thêm hàm lấy bố cục phòng hiện tại khi dựng lại. `ChargerSpawn.startDelaySeconds` đặt thời gian Húc Giáp chờ lúc vào phòng, mặc định là 0. [Module chiến đấu Hành trình](src/modules/run-combat.ts) · [Kiểm thử hai phòng](tests/run-combat.test.ts)

## Chơi võ đài 1B

Mở [võ đài 1B](http://localhost:5173/?encounter=arena) hoặc thêm `?encounter=arena` vào địa chỉ Vite. Bảng **Chế độ** bên phải có liên kết tới sân tập, hai trận thử riêng và võ đài. Mỗi đợt mở bằng màn giới thiệu, đọc cách vượt đợt rồi chọn **Bắt đầu đợt** hoặc nhấn `Esc`. Bảng **Võ đài 1B** hiện số đợt, HP và trạng thái từng quái.

| Đợt | Bố trí | Gợi ý |
| --- | --- | --- |
| 1 | Một Húc Giáp phía trên, rào gỗ và tường bê tông sau lưng Keneji, hai bên còn đường né | Dash Strike khi nó lấy đà, hoặc né ngang khi vệt chuyển đỏ để nó phá rào và choáng ở tường. |
| 2 | Một Gai Nhãn lệch về góc trái, trụ bê tông bên trái làm vật chắn | Đi ngang khi vệt ngắm chuyển đỏ, đợi đủ ba viên rồi áp sát trong 2,4 giây hồi thế. |
| 3 | Một Húc Giáp phía trước và một Gai Nhãn ở góc chéo bên phải | Phát bắn đầu đến khoảng 0,5 giây sau cú húc đầu. Giữ một lượt Dash cho cú húc. |

- **Một phòng, một lần nạp.** Vào võ đài là vào phòng `arena-1b`, Keneji có 70/70 năng lượng và 100 HP. Năng lượng không hồi khi chờ, tạm dừng, dọn quái hay sang đợt. Lao một lần ở đợt 1 và một lần ở đợt 2 thì vào đợt 3 còn 0. Giữ cả hai cú thì vào đợt 3 vẫn còn 70. Ở 0 năng lượng vẫn đánh thường, Dash, Dash Strike, ném và thu búa. HP cũng giữ nguyên qua các đợt.
- **Bắt đầu mỗi đợt.** Keneji về giữa sân, búa về tay, đủ lượt Dash, rào gỗ được dựng lại, bãi điện và đạn cũ được dọn. HP và năng lượng giữ nguyên.
- **Qua đợt.** Đợt được tính là sạch khi mọi quái của đợt còn 0 HP và không còn viên đạn nào đang bay. Húc Giáp gục nằm lại trên sân, Gai Nhãn gục rời sân, cả hai cùng đọc HP từ bộ máu chung. Sân đợi Keneji kết thúc Dash, cú lao và đòn đang vung rồi mới dừng ở màn **Đã qua đợt**. Chọn **Sang đợt** để xem màn mở đầu của đợt kế.
- **Chơi lại đợt.** Có trong menu tạm dừng, màn qua đợt, màn thua và màn thắng. Đợt được dựng lại và Keneji về đúng HP và năng lượng ghi lại lúc bắt đầu đợt đó. Thao tác này không gọi `enterPlayerRoom` nên năng lượng không bao giờ cao hơn lúc vào đợt.
- **Chơi lại từ đầu.** Nhấn `R`, **Đặt lại sân** hoặc nút **Chơi lại từ đầu**. Đây là vào lại phòng nên Keneji có 70/70 năng lượng, 100 HP và quay về màn mở đầu của đợt xuất phát. Đợt xuất phát là đợt 1, hoặc đợt ghi trong `&wave=` của địa chỉ.
- **Thắng và thua.** Keneji gục thì hiện màn thua với **Chơi lại đợt** hoặc **Chơi lại từ đầu**. Dọn xong đợt 3 thì hiện **Hoàn thành võ đài 1B**.
- **Chọn đợt để so sánh.** Thêm `&wave=2` hoặc `&wave=3`, ví dụ `?encounter=arena&wave=3`. Mở bằng địa chỉ này là vào phòng mới nên có 70/70 năng lượng. `R` và **Chơi lại từ đầu** khi đó đưa về đợt ghi trong địa chỉ. Bỏ `&wave=` để quay về đợt 1.

**Giới hạn võ đài.** Lượt bay về của Mjölnir và bãi điện không bị vật cản chặn. Búa bay về xuyên tường để luôn về tay, bãi điện có thể chạm quái ở phía bên kia một bức tường mỏng. Lượt ném đi dừng ở tường bê tông và đáp tại đó, rào gỗ không chặn búa. Thời điểm lệch 0,5 giây ở đợt 3 chỉ đúng khi Keneji còn ở gần vị trí xuất phát lúc bắt đầu, vì Húc Giáp chỉ lấy đà khi thấy Keneji trong tầm húc. Chưa có âm thanh, chưa có thông số cân bằng cuối và chưa đo hiệu năng.

## Phase 2A · Chọn cổng Hành trình (#40)

Sau khi dọn Trạm tiền tiêu, dùng chuột bấm thẻ hoặc lòng cổng. Dùng `1` cho **Sinh lực** hoặc `2` cho **Bước sấm**. Có thể dùng `Tab` để tới thẻ và `Enter` hoặc `Space` để chọn. Hai phím số vẫn dùng được khi xoay camera làm cổng rời khung hình.

| Cổng | Thưởng đến hết lượt | Đội hình ở Khu phong tỏa |
| --- | --- | --- |
| Sinh lực · `1` | +25 HP hiện tại và +25 HP tối đa | 2 Húc Giáp, 1 Gai Nhãn |
| Bước sấm · `2` | +1 lượt Dash, tổng cộng 3 lượt, HP giữ nguyên | 1 Húc Giáp, 2 Gai Nhãn |

Cả hai cửa nạp đầy 70 năng lượng, đưa búa về tay và hồi đủ Dash. Ký hiệu chữ thập xanh và tia sét hổ phách theo cổng 3D khi xoay camera. Trạm tiền tiêu có vạch xanh bạc màu và nắp kỹ thuật. Khu phong tỏa có vệt cảnh giới và thép gỉ. Bật **Giảm chuyển động** để dừng chuyển động của lõi cổng.

Để ghép chế độ Hành trình, nhập `src/view/run-gates.css`, gọi `createRunGates({ viewport, onChoose })` sau khi có canvas và gắn `root` vào cùng cảnh với `buildArena(scene)`. Gọi `update({ room, reward, choiceId, camera, reducedMotion, timeSeconds })` trước khi vẽ, kể cả khi đang tạm dừng, để cập nhật camera và phản hồi trên cổng. Chỉ truyền `choiceId` khi đã dừng mô phỏng và bỏ điều khiển đang chờ. Ẩn bảng tạm dừng mặc định ở bước này. Có thể truyền đồng hồ trình bày để lõi vẫn chuyển động trong lúc chọn.

Trong `onChoose(reward, choiceId)`, gọi `run.choose` trước. Khi thành công, hủy đầu vào cũ, đặt lại mô phỏng theo phòng mới, truyền `choiceId: null` rồi đưa tiêu điểm về nút **Bắt đầu** của phòng 2. Dùng `dispose()` khi gỡ chế độ để thu hồi hình học, vật liệu, thẻ HTML và các bộ nghe đầu vào.

Chạy `node scripts/kiem-tra-cong.mjs` với Playwright và Chromium đã cài. Nếu Playwright ở ngoài dự án, đặt `PLAYWRIGHT_40` thành đường dẫn thư mục gói. Bộ thử tự dựng trang cổng trên `127.0.0.1` với cổng mạng ngẫu nhiên và tự đóng sau khi chạy. Các ca kiểm tra gồm giữ `Space` từ trước khi bảng mở, lặp phím với `Ctrl`, mất tiêu điểm hoặc chuyển trạng thái hiển thị, lần bấm mới hợp lệ, click không kèm thao tác trỏ và hiệu ứng trỏ khi lòng cổng bị che.

Trang thử kiểm tra riêng phần cổng. Kiểm thử tích hợp [#41](https://github.com/bwv-kien-lmt/rougelike_project/issues/41) chạy trên trang game bằng `node scripts/kiem-tra-hanh-trinh.mjs`.

## Tích hợp module

[Cấu hình chung](src/game/config.ts) khai báo nửa chiều rộng, nửa chiều sâu, điểm xuất phát, bước mô phỏng và thông số camera. Độ dài tính bằng mét, thời gian tính bằng giây, `facing` dùng radian quay quanh Y, góc 0 hướng `+Z`. Thực thể và vùng đánh nằm trên XZ tại `Y = 0`. [Kiểu dữ liệu chung](src/game/contracts.ts) độc lập với Three.js.

- Vòng mô phỏng bước cố định 60 Hz. Mỗi bước xử lý lô lệnh đang chờ, chạy `step(dt)`, rồi chuyển sự kiện tới các module. Sân tập chạy người chơi, đòn đánh, Mjölnir, đích tập rồi lao theo búa. Trận Húc Giáp chạy người chơi, vật cản, đòn đánh, Mjölnir, lao theo búa rồi Húc Giáp. Trận Gai Nhãn dùng cùng thứ tự với Gai Nhãn ở cuối. Võ đài 1B chạy người chơi, vật cản, đòn đánh, Mjölnir, lao theo búa, Húc Giáp, Gai Nhãn rồi bộ điều khiển đợt. Nhờ vậy vật cản giới hạn vị trí Keneji ngay sau khi di chuyển. Lệnh phát trong một lượt được xử lý ở bước kế tiếp. Sự kiện phát từ `event()` cũng đợi lượt chuyển tiếp kế tiếp. Riêng `hit` được chuyển ngay khi phát, để đòn nặng ngắt Keneji trước khi lệnh kế tiếp kịp trừ năng lượng hoặc ra đòn. Khi tạm dừng hoặc mất tiêu điểm, runtime bỏ điều khiển đang chờ và chuyển `input-cancelled` ngay. Các lệnh `attack` và `attack-ended` còn chờ, kể cả lệnh module gửi qua `GameContext` khi xử lý việc hủy đầu vào, giữ thứ tự và đợi mô phỏng chạy tiếp. Khi đặt lại sân, runtime hủy đầu vào, xóa toàn bộ lệnh và sự kiện còn chờ, xóa thực thể và đồng hồ rồi gọi `reset()` của mỗi module. [Vòng mô phỏng](src/game/simulation.ts)
- **#2 · Người chơi và đầu vào.** Lấy Keneji bằng `getPlayer(state)`. `move.direction` là hướng trên XZ đã đổi từ trục màn hình và được module người chơi chuẩn hóa. `primary` gửi `pressed` và `released` với điểm ngắm tại từng cạnh, kèm `gesture` là `tap` hoặc `hold` khi nhả. `pressed` chuyển tiếp trong Dash có thể thiếu `released` hoặc `cancelled`. Module nhận bỏ qua mọi lệnh `primary` khi `damageTakenMultiplier === 0` và chỉ nhận lần nhả có lần nhấn hợp lệ tương ứng. Xóa lần nhấn đang chờ khi nhận `primary` với `phase: 'cancelled'`, `input-cancelled`, `dash-started` hoặc khi reset. `dash-started` và `dash-ended` mang ID Keneji. `upgradePlayerDash()` mở lượt thứ ba hoặc giảm khoảng chờ, giữ thời điểm hồi của các lượt đã dùng. [Module người chơi](src/modules/player.ts)
- **#3 và #5 · Đòn đánh.** Chỉ `released` với `gesture: 'tap'` mới ra đòn. Hướng đánh khóa theo điểm ngắm lúc nhả, dùng điểm nhấn hoặc hướng nhìn khi thiếu điểm đó. Cửa sổ Dash Strike tính lúc nhấn, nhận cả lần chạm mới ở tick Dash kết thúc, trước khi `dash-ended` được chuyển. `player.dash.blocked` khóa Dash khi đòn 3 đang vung. Mỗi đòn có một mã riêng dùng cho mọi mẫu `attack`, kèm `attack-ended` sau mẫu cuối hoặc khi Dash ngắt đòn. Đặt lại sân xóa cả đòn và lịch sử trúng. Hoạt ảnh và dấu vùng đọc `player.melee`, giữ thế hồi cuối khi mô phỏng dọn đòn hoặc bắt đầu đòn nối. [Module đòn đánh](src/modules/attacks.ts) · [Hiển thị Keneji](src/view/player.ts)
- **#4 · Đích tập và xử lý trúng.** Xét giao nhau giữa bán kính đích và vùng tròn hoặc capsule của `attack` trên XZ, với dung sai 10⁻⁹ m tại biên. Mỗi đích chỉ nhận một lần trúng theo mã đòn, kể cả khi nhận mẫu ở các bước khác nhau hoặc hồi sinh lúc đòn còn hiệu lực. `hit` báo lượng HP thực mất, loại tác động và thời lượng choáng từ đòn. Khi cạn máu, đích phát thêm `entity-defeated`. Đòn nặng ngắt tư thế lấy đà mô phỏng của đích, và cả hai loại tác động có thể truyền `stunSeconds`. Đích nháy sáng khi trúng, có dấu vàng xoay khi choáng và hạ xuống khi cạn máu. [Module đích tập](src/modules/targets.ts)
- **#6 và #21 · Mjölnir.** `player.hammerState` báo `held`, `outbound`, `grounded` hoặc `returning`. `getHammer(state)` trả thực thể XZ khi búa rời tay. Mỗi chiều bay phát mẫu capsule với `sourceId` của Keneji và một mã đòn dùng đến `attack-ended`. Module dọn bãi hết hạn trước khi xử lý búa đáp. Mỗi bãi ghi lần tiếp xúc đầu và lần rời đầu theo ID mục tiêu. Lần tiếp xúc đầu gửi `attack` với `targetId`, `damage: 0` và `stunSeconds: 0.35`, rồi gửi `attack-ended`. `stunSeconds` bằng 0 nếu Húc Giáp đang lao lúc ghi tiếp xúc. Bộ nhận đòn cũng kiểm tra trạng thái lao lúc nhận `attack`. Module chạy sau bước di chuyển của Keneji và trước bước di chuyển của quái. Mục tiêu còn trong lần tiếp xúc đầu nhận `slowUntil` tối đa đến tick kế tiếp hoặc lúc bãi tắt. Xóa bãi cũng dọn lịch sử tiếp xúc của bãi. [Module Mjölnir](src/modules/hammer.ts)
- **#7 · Lao theo búa và năng lượng.** `player.energy` bắt đầu 70, `specialConfig.cost` là 35. `player.specialFlight` khác `null` trong lúc lao, `isSpecialFlying(player, tick)` báo trạng thái này. `damageTakenMultiplier` là 0 khi Dash, 0,3 khi lao và 1 ở trạng thái còn lại. Module nhận sát thương nhân hệ số này vào đòn nhắm Keneji. `hit` có `targetId` là Keneji và `impact: 'heavy'` khi hệ số bằng 1 sẽ làm khựng 0,32 giây, hủy lần giữ và ngắt đòn cận chiến. Đòn nhẹ không ngắt. Lúc đáp, mỗi mục tiêu nhận một `attack` có `targetId`, `sourceId` của Keneji và mã riêng, kèm `attack-ended`. Vùng mạnh có `impact: 'heavy'` và `stunSeconds: 1`, vùng yếu có `impact: 'light'`. Module nhận phải bỏ qua `attack` có `targetId` khác mục tiêu của mình. Sau khi nhận `hit` của cú lao, mục tiêu chịu thêm hai đòn nhẹ cách nhau 1 giây, mỗi đòn có mã riêng `<mã cú lao>-tick-1` và `-tick-2`. `electrifiedUntil` báo nhiễm điện cho view. Cú lao đọc HP của đích tập từ `practice` và HP của quái từ `getCombatHealth`, nên Gai Nhãn chỉ cần dùng `ensureCombatHealth` và `resolveAttackHit` như Húc Giáp. `enterPlayerRoom(state, roomId)` nạp đầy năng lượng khi đổi sang mã phòng mới và bỏ qua nếu vẫn cùng phòng. Sân tập dùng mã `training`. [Module lao theo búa](src/modules/special.ts) · [Cấu hình lao](src/game/special.ts)
- **#8 · Húc Giáp.** `resolveAttackHit` xét va chạm, áp dụng `damageTakenMultiplier`, nhớ mục tiêu đã trúng theo mã đòn và phát `hit` với `impact` cùng lượng máu thực mất. Module nhận lệnh `attack-ended` để xóa mã. `createObstaclesModule` tạo vật cản XZ và giới hạn vị trí của Keneji trước khi lấy mẫu đòn đánh. [Hàm chiến đấu](src/game/combat.ts) · [Vật cản](src/game/obstacles.ts)
- **#9 · Gai Nhãn.** `spawnShooter(state, id, position, facing?)` đặt một Gai Nhãn 60 HP qua `ensureCombatHealth`. `createShooterSimulation(getPlayer)` trả module điều khiển mọi Gai Nhãn và đạn trên sân. Module nhận đòn của Keneji qua `resolveAttackHit`, bỏ qua `attack` có `targetId` khác và xóa mã khi nhận `attack-ended`. Khi cạn máu, Gai Nhãn rời `state.entities`. Đạn là thực thể `projectile`, gây 6 sát thương nhẹ lên Keneji qua `resolveAttackHit`. Chỉ vật cản có `breakable: false` chặn tầm nhìn và đạn, mọi vật cản đều chặn di chuyển. Module không nạp năng lượng, phần chuyển đợt của #10 tự gọi `enterPlayerRoom` khi cần. [Gai Nhãn](src/game/shooter.ts) · [Trận thử](src/modules/shooter-encounter.ts)
- **#10 · Võ đài 1B.** `createArena(startWave)` trả các module `obstacles`, `chargers`, `shooters`, `waves` và các lệnh `status`, `begin`, `advance`, `replay` cho giao diện. Vật cản dùng `createObstaclesModule`. `restore(state)` dựng lại vật cản bị phá và nhận vị trí mới của Keneji mà không quét va chạm từ vị trí cũ. Húc Giáp dùng `createChargerModule(spawns, { spawnOnReset: false })` và `spawnCharger(state, spawn, lastSeen)`. Gai Nhãn dùng `createShooterSimulation` và `spawnShooter`. Bộ điều khiển đợt gọi `enterPlayerRoom(state, 'arena-1b')` đúng một lần trong `reset()`, không gọi khi dựng đợt. Đợt được dựng khi mô phỏng đang dừng. Trước khi dựng lại hoặc sang đợt, giao diện gọi `simulation.discardPending()` để bỏ các lệnh `attack`, `attack-ended` và sự kiện còn chờ, nên mẫu đòn của đợt cũ không trúng quái của đợt mới. Bộ điều khiển không xử lý sự kiện, chỉ đọc HP ở `step()`, nên không phát `hit` lồng nhau và không sửa tập đang được duyệt. [Võ đài 1B](src/modules/arena.ts)
- **Hiển thị thực thể.** [Bộ gắn view](src/view/entities.ts) nhận factory theo `EntityKind`. View trả `root` dạng `Object3D`, có thể triển khai `update()` và `dispose()`. Runtime tự đồng bộ vị trí, hướng và vòng đời theo `state.entities`. Đặt hiệu ứng, độ cao và các mesh con dưới `root`. Module giữ trạng thái riêng theo ID khi cần thêm dữ liệu ngoài kiểu `GameEntity` chung.

## Tài liệu thiết kế

- [Kế hoạch roguelite web](KE-HOACH-ROGUELITE-WEB.md)
- [Đặc tả chiến đấu Keneji Phase 1](PHASE-01-KENEJI.md)
- [Phân công Phase 1](PHASE-01-PARTS.md)
- [Hướng dẫn chơi](HUONG-DAN-CHOI.md)
