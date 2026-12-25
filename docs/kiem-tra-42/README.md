# Bàn giao kiểm thử Phase 2A · #42

Kiểm thử từ bản tích hợp `2c00c79` của `main`. Hành trình có hai phòng, hai lựa chọn thưởng một lần và màn kết quả. Phase 2B phụ trách mở rộng khu vực, điểm nghỉ, quái thường, tinh anh và boss. Nguyên liệu, nâng cấp vĩnh viễn và bản lưu thuộc Phase 3.

## Kết quả

| Cách kiểm tra | Bằng chứng |
| --- | --- |
| Bản `dist` tại 1366×768 | Dọn Trạm tiền tiêu, bấm thẻ **Sinh lực**, kiểm tra cộng đúng 25 HP hiện tại/tối đa và giữ hai Dash, rồi dọn Khu phong tỏa để thắng. `Enter` ở màn kết quả mở lượt mới. |
| Bản `dist` tại 1280×820 | Dọn Trạm tiền tiêu, nhấn `2` chọn **Bước sấm**, kiểm tra giữ HP và có ba Dash. Bắt đầu Khu phong tỏa, đứng yên cho quái hạ Keneji. `R` mở lượt mới. Cả hai nhánh đều thử tải lại. |
| Điều khiển Hành trình trên bản `dist` | Giữ Space từ trong trận, Tab tới Sinh lực, lặp Ctrl+Space rồi nhả. Nhấn giữ Space lần mới, chuyển tab, quay lại và nhả. Bảng cổng vẫn chờ chọn. Bấm thẻ hoặc `2` sau đó đưa vào phòng 2 đúng một lần. Thử Ctrl+Space lúc nút chơi lại đang có tiêu điểm. |
| Nút Bắt đầu trên bản `dist` | Nhấp đúp giữa nút ở cả hai phòng tại 1366×768. Ở 1280×820, giữ lần nhấn thứ hai tại cùng tọa độ khoảng 245 ms ở cả hai phòng. HUD giữ 70/70, bài kiểm tra theo dõi thông báo đòn và trạng thái giữ chuột, cú lao. Nhấp trái mới ở đúng điểm đó ra đòn hợp lệ. |
| Năm chế độ cũ trên bản `dist` | Hai kích thước đều thử bảng Chế độ bằng bàn phím, HUD, ném/thu búa, Dash, Esc và đặt lại. Mô phỏng Võ đài xác nhận HP và năng lượng theo mốc đầu đợt khi chơi lại, giữ nguyên giữa các đợt và nạp 70 khi chơi lại phòng. |
| Mô phỏng 60 Hz bằng Node | Kiểm tra `choiceId` cũ, hai đội hình, Dash thứ ba, hết đạn mới mở cổng, sát thương chí tử cùng tick quái cuối, chốt kết quả giữa các bước và dọn trạng thái. Tệp `aim.test.ts` so vòng đáp với vị trí thực sát rào/tường, gồm mốc Z = 1,19. Bản `dist` thử giữ trái, rê khỏi sân rồi thả giữ nguyên năng lượng, sau đó lao hợp lệ từ 70 xuống 35. |
| Chromium dàn dựng · #41 | Bản đóng gói trong bộ nhớ đặt HP/năng lượng, kết thúc phòng có kiểm soát và bước tick cố định cho các ca nhấp Bắt đầu. Thêm vật che trên cảnh game tích hợp ở góc 62° và −125° để thử vùng nhấp, sáng lòng cổng và trạng thái con trỏ. Thẻ HTML vẫn chọn được. |
| Chromium dàn dựng · #40 | Cổng, camera và vật che trong trang cô lập. Kiểm tra cặp phím, lặp phím có Ctrl, mất tiêu điểm, thao tác ngoài bảng và đường ngắm bị che. |

**Lỗi đã sửa.** Trên `2c00c79`, giữ con trỏ trên lòng Sinh lực rồi chuyển góc camera bằng các phím của thanh **Xoay** làm ánh sáng và con trỏ tay mắc tại vị trí cũ đến lần rê chuột kế tiếp. Ca Chromium thất bại vì `data-over-aperture` vẫn hiện. Cổng nay xác định lại vùng trỏ tại tọa độ hiện tại bằng camera mới và phép kiểm tra vật che. Ca chạy trên `dist` kiểm tra vị trí cũ thôi sáng và vị trí mới sáng khi rê tới.

**Tài nguyên.** Kịch bản dọn phòng 1, luân phiên hai thưởng, vào phòng 2 rồi nhấn `R` tám lần trong cùng trang. Đo ở cùng màn giới thiệu phòng 1, sau khi thu gom rác cưỡng bức đối với heap. Ba lượt đầu làm nóng, kiểm tra chênh lệch heap các lượt sau với lượt ba dưới 1 MiB. Đối chiếu số hình học, texture, chương trình shader, nút DOM và bộ nghe sau từng lượt. Three.js chỉ nạp từng hình của bộ hiệu ứng va chạm khi cần vẽ lần đầu. Đồng hồ ghi riêng các hình đã nạp trong bộ hiệu ứng dùng chung để đối chiếu số tài nguyên còn lại sau mỗi lần đặt lại.

Số hình học tăng từ 368 lên 369 khi vệt hiệu ứng dùng chung nạp `ShapeGeometry`, sau đó giữ ở 369. Sau khi trừ bộ hiệu ứng, cả tám lượt cùng ở 366 hình học, 4 texture, 9 chương trình shader, 452 nút DOM và 82 bộ nghe. Heap sau thu gom cao nhất khoảng 10,40 MB, cao hơn mốc lượt ba 278 KiB. Chênh lệch một hình ở lần chạy trước đến từ cùng cơ chế nạp lần đầu, nên phép đo nay kiểm tra riêng bộ hiệu ứng.

## Ảnh từ bản đóng gói

Ảnh nguyên khung với HUD, chụp từ kịch bản dùng thao tác Chromium và sát thương của game. Lượt chụp Sinh lực chuyển từ 100/100 sang 125/125 HP và thắng ở 125/125 HP. Lượt chụp Bước sấm chuyển phòng với 80/100 HP và thua ở 0/100 HP. HP có thể thay đổi giữa các lần chạy. Các ca dàn dựng dùng kết quả kiểm thử trong bảng trên làm bằng chứng.

| Khung | Mở Hành trình | Hai cổng và HUD | Kết quả phòng 2 |
| --- | --- | --- | --- |
| 1366×768 | [Trạm tiền tiêu](hanh-trinh-1366.png) | [Bảng chọn, tiêu điểm ở Sinh lực](chon-cong-1366.png) | [Chiến thắng qua Sinh lực](chien-thang-1366.png) |
| 1280×820 | [Trạm tiền tiêu](hanh-trinh-1280.png) | [Bảng chọn và HUD](chon-cong-1280.png) | [Thất bại qua Bước sấm](that-bai-1280.png) |

## Tái hiện

Windows 11, Core i5-1240P, Node 22.14.0, npm 10.9.2, Playwright 1.64.1, Chromium 156.0.8078.4 chạy ẩn, DPR 1 và giảm chuyển động. Bản `dist` chạy WebGL qua ANGLE D3D11 trên Intel Iris Xe. Các ca dàn dựng dùng SwiftShader. Bộ thử chỉ mở cổng tạm trên `127.0.0.1` và tự đóng sau khi chạy.

`npm ci`, kiểm tra kiểu, 68/68 kiểm thử Node, hai bản build và `git diff --check` đều đạt. #40 đạt 6/6 ca Chromium. #41 đạt 24/24 ca Chromium. Bản `dist` đạt 5/5 ca Chromium. JavaScript của bản build chuẩn và bản có bản đồ nguồn ẩn có cùng SHA-256 `ce871f9e1c8f81295171c99e87015c7c7b76390760dd69e089a9d2da0e5a2195`. Vite báo tệp JavaScript khoảng 738 kB sau rút gọn.

```powershell
npm.cmd ci
npm.cmd run test:types
npm.cmd test
npm.cmd run build
git diff --check

$playwright42 = 'C:/Users/kien.lmt/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright'
$env:PLAYWRIGHT_40 = $playwright42
$env:PLAYWRIGHT_41 = $playwright42
$env:PLAYWRIGHT_42 = $playwright42
node scripts/kiem-tra-cong.mjs
node scripts/kiem-tra-hanh-trinh.mjs

npm.cmd run build -- --sourcemap hidden
$env:ANH_42 = 'docs/kiem-tra-42'
node scripts/kiem-tra-2a.mjs
```

Đổi đường dẫn Playwright nếu cài ở nơi khác. Bỏ biến `ANH_42` để chạy mà không ghi ảnh. Có thể đặt `SWIFTSHADER_42=1` nếu máy cần kết xuất phần mềm. Bản đồ nguồn ẩn chỉ được Node dùng để kết nối đầu dò CDP lúc khởi tạo. Lượt chơi trên `dist` giữ nhịp khung hình và các bước 60 Hz của game. Đầu dò đọc vị trí để định hướng chuột, kiểm tra tài nguyên và trạng thái. Chuột và phím Chromium phát toàn bộ thao tác chiến đấu. Các giá trị HP, năng lượng, đội hình và kết quả đến từ mô phỏng đang chơi.

Để chụp thủ công, mở `?encounter=run` trên bản đóng gói cục bộ và chụp màn **Bắt đầu phòng 1**. Chụp tiếp khi hai cổng hiện sau khi hạ quái và khi có kết quả phòng 2. Ở 1366×768, cụm nút cuối bảng điều khiển bên phải cần cuộn nhẹ. HUD chiến đấu nằm trọn trong khung. [Hướng dẫn chơi](../../HUONG-DAN-CHOI.md#hành-trình-2a--qua-hai-phòng)

Phép đo tám lượt có phạm vi một phiên trình duyệt. Số đếm WebGL phản ánh tài nguyên do Three.js theo dõi. Cần phiên chạy dài hơn để đánh giá ổn định bộ nhớ và chơi thử trên máy khác để đánh giá độ khó, tốc độ khung hình và độ trễ phần cứng.
