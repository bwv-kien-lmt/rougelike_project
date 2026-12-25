# Bàn giao kiểm thử Phase 2A · #42

Kiểm thử từ bản tích hợp `2c00c79` của `main`. Hành trình có hai phòng, hai lựa chọn thưởng một lần và màn kết quả. Phase 2B phụ trách mở rộng khu vực, điểm nghỉ, quái thường, tinh anh và boss. Nguyên liệu, nâng cấp vĩnh viễn và bản lưu thuộc Phase 3.

## Kết quả

| Cách kiểm tra | Bằng chứng |
| --- | --- |
| Bản `dist` tại 1366×768 | Dọn Trạm tiền tiêu, bấm thẻ **Sinh lực**, kiểm tra cộng đúng 25 HP hiện tại/tối đa và giữ hai Dash, rồi dọn Khu phong tỏa để thắng. `Enter` ở màn kết quả mở lượt mới. |
| Bản `dist` tại 1280×820 | Dọn Trạm tiền tiêu, nhấn `2` chọn **Bước sấm**, kiểm tra giữ HP và có ba Dash. Bắt đầu Khu phong tỏa, đứng yên cho quái hạ Keneji. `R` mở lượt mới. Cả hai nhánh đều thử tải lại. |
| Điều khiển Hành trình trên bản `dist` | Giữ Space từ trong trận, Tab tới Sinh lực, lặp Ctrl+Space rồi nhả. Nhấn giữ Space lần mới, chuyển tab, quay lại và nhả. Bảng cổng vẫn chờ chọn. Bấm thẻ hoặc `2` sau đó đưa vào phòng 2 đúng một lần. Thử Ctrl+Space lúc nút chơi lại đang có tiêu điểm. |
| Lời nhắc Mjölnir · #41 và bản `dist` | Ca có bước cố định dùng chuột phải để ném và thu búa trong trận, sau đó mở cổng khi búa còn dưới đất. Chuột phải vào lòng cổng và thẻ giữ nguyên màn chọn và trạng thái búa nằm đất. Kiểm tra HUD khi chọn cổng và khi thắng/thua với búa dưới đất. Hai lượt trên bản `dist` cũng kiểm tra lời nhắc trước khi chụp ảnh. |
| Nút Bắt đầu trên bản `dist` | Nhấp đúp giữa nút ở cả hai phòng tại 1366×768. Ở 1280×820, giữ lần nhấn thứ hai tại cùng tọa độ khoảng 245 ms ở cả hai phòng. HUD giữ 70/70, bài kiểm tra theo dõi thông báo đòn và trạng thái giữ chuột, cú lao. Nhấp trái mới ở đúng điểm đó ra đòn hợp lệ. |
| Năm chế độ cũ trên bản `dist` | Hai kích thước đều thử bảng Chế độ bằng bàn phím, HUD, ném/thu búa, đặt lại trước khi thử Dash 2/2 → 1/2, Esc tạm dừng/tiếp tục và đặt lại lần cuối. Mô phỏng Võ đài xác nhận HP và năng lượng theo mốc đầu đợt khi chơi lại, giữ nguyên giữa các đợt và nạp 70 khi chơi lại phòng. |
| Mô phỏng 60 Hz bằng Node | Kiểm tra `choiceId` cũ, hai đội hình, Dash thứ ba, hết đạn mới mở cổng, sát thương chí tử cùng tick quái cuối, chốt kết quả giữa các bước và dọn trạng thái. Tệp `aim.test.ts` so vòng đáp với vị trí thực sát rào/tường, gồm mốc Z = 1,19. Bản `dist` thử giữ trái, rê khỏi sân rồi thả giữ nguyên năng lượng, sau đó lao hợp lệ từ 70 xuống 35. |
| Chromium dàn dựng · #41 | Bản đóng gói trong bộ nhớ đặt HP/năng lượng, kết thúc phòng có kiểm soát và bước tick cố định cho các ca nhấp Bắt đầu. Thêm vật che trên cảnh game tích hợp ở góc 62° và −125° để thử vùng nhấp, sáng lòng cổng và trạng thái con trỏ. Thẻ HTML vẫn chọn được. |
| Chromium dàn dựng · #40 | Cổng, camera và vật che trong trang cô lập. Kiểm tra cặp phím, lặp phím có Ctrl, mất tiêu điểm, thao tác ngoài bảng và đường ngắm bị che. |

**Lỗi đã sửa.** Trên `2c00c79`, giữ con trỏ trên lòng Sinh lực rồi chuyển góc camera bằng các phím của thanh **Xoay** làm ánh sáng và con trỏ tay mắc tại vị trí cũ đến lần rê chuột kế tiếp. Ca Chromium thất bại vì `data-over-aperture` vẫn hiện. Cổng nay xác định lại vùng trỏ tại tọa độ hiện tại bằng camera mới và phép kiểm tra vật che. Ca chạy trên `dist` kiểm tra vị trí cũ thôi sáng và vị trí mới sáng khi rê tới.

Trên `489442a`, HUD Mjölnir vẫn nhắc **Bấm phải để thu búa** ở cổng nếu búa nằm dưới đất. HUD nay hiện **Chọn cổng để tiếp tục** khi đang chọn và **Lượt đã kết thúc** khi thắng hoặc thua. Trong trận, **Bấm phải để thu búa** hiện lại đúng lúc và chuột phải thực sự gọi búa về.

## Kiểm thử Dash trong Võ đài

Ở lần rà soát `32dd0c2`, Húc Giáp có thể húc trúng Keneji giữa lúc búa vừa về tay và lúc bài thử gửi Space. Trong thời gian khựng, Dash bị chặn và HUD giữ 2/2. Tái hiện bằng cách thêm lần lượt 200, 275 và 350 ms sau khi HUD xác nhận búa đã về. Trước khi tách hai thao tác, 1366×768 lỗi 3/3 ca, còn 1280×820 lỗi 1/3 ca ở mốc 275 ms. Cả bốn lỗi xuất hiện với 80/100 HP và **Khựng vì đòn nặng** ngay trước khi nhấn Space.

Bài thử nay hoàn tất mọi kiểm tra ném/thu búa rồi gửi `R`. Sau khi HUD xác nhận 100/100 HP, 70/70 năng lượng và 2/2 Dash, bài thử bắt đầu lại và nhấn Space ngay khi trạng thái chuyển sang đang đấu. Ở Võ đài, bước đặt lại phải hiện **Bắt đầu đợt 1**. Bài thử giữ bước tạm dừng/tiếp tục và xác nhận một lần đặt lại cuối.

Chạy riêng Võ đài sau khi đã thiết lập `PLAYWRIGHT_42` và build có bản đồ nguồn ẩn như mục [Tái hiện](#tái-hiện).

```powershell
node scripts/kiem-tra-2a.mjs --thu-dash-vo-dai
```

Ba khoảng chờ chỉ dùng trong ca tái hiện, luôn đặt trước lần nhấn `R`. Thời điểm trúng đòn phụ thuộc nhịp khung hình của trình duyệt. Phép kiểm tra Dash đọc HUD ở trận vừa đặt lại và gửi phím qua Chromium.

Sau khi sửa bài thử, cả 6/6 ca độ trễ đạt. Cả sáu lần đều ghi nhận 80/100 HP, **Khựng vì đòn nặng** và 2/2 Dash trước khi đặt lại, rồi chuyển 2/2 → 1/2 khi nhấn Space ở đợt mới.

Chạy liên tiếp hai lượt đầy đủ bằng `node scripts/kiem-tra-2a.mjs` với Playwright và Chromium đã cài. Mỗi lượt đạt 5/5 ca trên hai kích thước, gồm cả hai nhánh Hành trình, năm chế độ cũ và phép kiểm tra tài nguyên qua tám lần chuyển phòng. Mã JavaScript đóng gói trùng SHA-256 của lần chụp ảnh, nên tiếp tục dùng bộ sáu ảnh hiện có. Số lần đạt phản ánh môi trường Chromium cục bộ ghi bên dưới.

## Tài nguyên

Kịch bản dọn phòng 1, luân phiên hai thưởng, vào phòng 2 rồi nhấn `R` tám lần trong cùng trang. Đo ở cùng màn giới thiệu phòng 1, sau khi thu gom rác cưỡng bức đối với heap. Ba lượt đầu làm nóng, kiểm tra chênh lệch heap các lượt sau với lượt ba dưới 1 MiB. Đối chiếu số hình học, texture, chương trình shader, nút DOM và bộ nghe sau từng lượt. Three.js chỉ nạp từng hình của bộ hiệu ứng va chạm khi cần vẽ lần đầu. Đồng hồ ghi riêng các hình đã nạp trong bộ hiệu ứng dùng chung để đối chiếu số tài nguyên còn lại sau mỗi lần đặt lại.

Trong lần chạy chụp ảnh, cả tám lượt cùng ở 369 hình học, gồm ba hình dùng chung của bộ hiệu ứng, cùng 4 texture, 9 chương trình shader, 452 nút DOM và 82 bộ nghe. Heap sau thu gom cao nhất khoảng 10,38 MB, cao hơn mốc lượt ba 244 KiB. Ở lần chạy trước, `ShapeGeometry` của vệt hiệu ứng có thể được nạp muộn hơn và đưa số hình học từ 368 lên 369.

## Ảnh từ bản đóng gói

Ảnh nguyên khung với HUD, chụp từ kịch bản dùng thao tác Chromium và sát thương của game. Ở màn chọn 1366×768, búa đang bay đi và lượt Sinh lực chuyển từ 80/100 sang 105/125 HP, rồi thắng ở 105/125 HP. Ở màn chọn 1280×820, búa nằm dưới đất và lượt Bước sấm chuyển phòng với 100/100 HP, rồi thua ở 0/100 HP. Cả hai ảnh màn chọn đều hiện **Chọn cổng để tiếp tục**. HP có thể thay đổi giữa các lần chạy. Các ca dàn dựng dùng kết quả kiểm thử trong bảng trên làm bằng chứng.

| Khung | Mở Hành trình | Hai cổng và HUD | Kết quả phòng 2 |
| --- | --- | --- | --- |
| 1366×768 | [Trạm tiền tiêu](hanh-trinh-1366.png) | [Bảng chọn, tiêu điểm ở Sinh lực](chon-cong-1366.png) | [Chiến thắng qua Sinh lực](chien-thang-1366.png) |
| 1280×820 | [Trạm tiền tiêu](hanh-trinh-1280.png) | [Bảng chọn và HUD](chon-cong-1280.png) | [Thất bại qua Bước sấm](that-bai-1280.png) |

## Tái hiện

Windows 11, Core i5-1240P, Node 22.14.0, npm 10.9.2, Playwright 1.64.1, Chromium 156.0.8078.4 chạy ẩn, DPR 1 và giảm chuyển động. Bản `dist` chạy WebGL qua ANGLE D3D11 trên Intel Iris Xe. Các ca dàn dựng dùng SwiftShader. Bộ thử chỉ mở cổng tạm trên `127.0.0.1` và tự đóng sau khi chạy.

`npm ci` đã chạy ở lần bàn giao trước. Lần kiểm tra sau khi tách phép thử Dash dùng gói đã cài và đạt kiểm tra kiểu, 68/68 kiểm thử Node, build và `git diff --check`. #40 đạt 6/6 ca Chromium, #41 đạt 26/26 ca và bản `dist` đạt 5/5 ca mỗi lượt. JavaScript của bản build chuẩn và bản có bản đồ nguồn ẩn có cùng SHA-256 `0da49ac4c6c902dedcf1d7d33f5575732e3059b41051943bdb3539467dc350c9`. Vite báo tệp JavaScript khoảng 738 kB sau rút gọn.

```powershell
npm.cmd ci
npm.cmd run test:types
npm.cmd test
npm.cmd run build
git diff --check
```

Cài Playwright 1.64.1 và Chromium của phiên bản đó ngoài dự án, rồi chạy từ thư mục gốc kho mã. Cách này dùng thư mục tạm riêng cho cả gói npm và trình duyệt.

```powershell
$thuMucThu42 = Join-Path ([IO.Path]::GetTempPath()) ('keneji-playwright-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $thuMucThu42 | Out-Null
npm.cmd install --prefix $thuMucThu42 --no-save --no-package-lock playwright@1.64.1
$playwright42 = Join-Path $thuMucThu42 'node_modules/playwright'
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $thuMucThu42 'browsers'
node (Join-Path $playwright42 'cli.js') install chromium
```

Nếu đã có Playwright 1.64.1 và Chromium tương ứng, gán `$playwright42` tới thư mục gói `playwright` chứa `cli.js`. Dùng `PLAYWRIGHT_BROWSERS_PATH` của bản cài đó nếu trình duyệt nằm ở đường dẫn riêng. Có thể đối chiếu phiên bản gói bằng `node (Join-Path $playwright42 'cli.js') --version`.

```powershell
$env:PLAYWRIGHT_40 = $playwright42
$env:PLAYWRIGHT_41 = $playwright42
$env:PLAYWRIGHT_42 = $playwright42
node scripts/kiem-tra-cong.mjs
node scripts/kiem-tra-hanh-trinh.mjs

npm.cmd run build -- --sourcemap hidden
$env:ANH_42 = 'docs/kiem-tra-42'
node scripts/kiem-tra-2a.mjs
```

Bỏ biến `ANH_42` để chạy mà không ghi ảnh. Có thể đặt `SWIFTSHADER_42=1` nếu máy cần kết xuất phần mềm. Bản đồ nguồn ẩn chỉ được Node dùng để kết nối đầu dò CDP lúc khởi tạo. Lượt chơi trên `dist` giữ nhịp khung hình và các bước 60 Hz của game. Đầu dò đọc vị trí để định hướng chuột, kiểm tra tài nguyên và trạng thái. Chuột và phím Chromium phát toàn bộ thao tác chiến đấu. Các giá trị HP, năng lượng, đội hình và kết quả đến từ mô phỏng đang chơi.

Để chụp thủ công, mở `?encounter=run` trên bản đóng gói cục bộ và chụp màn **Bắt đầu phòng 1**. Chụp tiếp khi hai cổng hiện sau khi hạ quái và khi có kết quả phòng 2. Ở 1366×768, cụm nút cuối bảng điều khiển bên phải cần cuộn nhẹ. HUD chiến đấu nằm trọn trong khung. [Hướng dẫn chơi](../../HUONG-DAN-CHOI.md#hành-trình-2a--qua-hai-phòng)

Phép đo tám lượt có phạm vi một phiên trình duyệt. Số đếm WebGL phản ánh tài nguyên do Three.js theo dõi. Cần phiên chạy dài hơn để đánh giá ổn định bộ nhớ và chơi thử trên máy khác để đánh giá độ khó, tốc độ khung hình và độ trễ phần cứng.
