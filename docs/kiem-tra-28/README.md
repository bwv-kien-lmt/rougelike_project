# Kiểm chứng tích hợp Phase 1.5 · #28

## Môi trường

Máy phát triển Windows 11 Home build 26300, Intel Core i5-1240P, 11,7 GiB RAM hệ thống nhận, chế độ điện ASUS Recommended và Intel Iris Xe Graphics (trình điều khiển 32.0.101.7088). Dùng Node 22.14.0, npm 10.9.2, Playwright 1.64.1 và Chromium headless 156.0.8078.4, DPR 1, khung 1366×768 và canvas 1030×516. ANGLE Vulkan 1.3.0 SwiftShader Subzero kết xuất bằng CPU. ANGLE Direct3D 11 dùng Iris Xe ngay trên máy này.

## Bóng Varkha trên bản tích hợp

So sánh 2048×2048 và 1024×1024 trên cùng mã game sau khi tích hợp #27. Mỗi lượt mở trang mới, làm nóng 24 khung rồi lấy 112 khoảng giữa hai callback `requestAnimationFrame`. Mỗi khung tiến đúng ba tick để hai mức bóng vẽ cùng một chuỗi cảnh. Varkha chuyển pha ở tick 1 bằng đòn mẫu. Keneji được hồi HP trong kịch bản đo để có đủ mẫu. Phép thử giữ nguyên camera, kích thước canvas, hình học, ánh sáng, vùng báo và thứ tự diễn biến. Median và p95 dùng vị trí `floor(n × p)` trên dãy tăng dần, đếm từ 0. FPS bằng số khoảng khung chia tổng thời gian của chúng.

| Cặp | Thứ tự bóng | FPS 2048 → 1024 | Trung vị khung 2048 → 1024 (ms) | p95 khung 2048 → 1024 (ms) |
| --- | --- | ---: | ---: | ---: |
| 1 | 2048 rồi 1024 | 13,13 → 15,03 | 66,7 → 66,7 | 166,6 → 116,7 |
| 2 | 1024 rồi 2048 | 13,15 → 16,27 | 66,7 → 66,6 | 150,1 → 116,7 |
| 3 | 2048 rồi 1024 | 13,25 → 16,08 | 66,7 → 66,6 | 150,1 → 133,3 |
| 4 | 1024 rồi 2048 | 13,80 → 16,31 | 66,7 → 66,6 | 150,0 → 116,8 |

Mỗi mức có 448 khoảng khung. p95 trong từng cặp giảm 11–30%. Lượt vẽ trung vị/p95 đều là 268/282, số tam giác là 16.147/16.247, tính cả lượt bóng. Trung vị khoảng khung vẫn xấp xỉ 67 ms. Giữ bóng 2048 mặc định. Mở `?encounter=boss&bong=nhe` để dùng bóng 1024.

Hai ảnh chụp tại cùng tick 457 ở pha 2, góc 22°/55°, khi Varkha báo bổ chấn động. [Bóng 2048](bong-2048.png) · [Bóng 1024](bong-1024.png)

Ở 1024, các cạnh bóng chân và thân quanh Varkha thay đổi nhẹ, đường viền và nan của vùng báo vẫn đọc được. Trong canvas, 1.072/531.480 pixel RGB khác nhau giữa hai ảnh và 100 pixel lệch hơn 8/255 ở ít nhất một kênh, tập trung gần Varkha. Đây là một mẫu ảnh đánh giá ở góc mặc định.

Kết quả trước đó của #27 dùng một lượt mỗi phiên bản ở 1366×768, cho trung vị lượt vẽ 542 → 268, tam giác 11.431 → 16.147 và p95 khoảng khung 133,4 → 100,0 ms. Lượt nháp khác cho p95 150,1 → 183,3 ms. Mẫu nháp đổi bóng tại `0b5e2d5`, 1440×900, cho p95 133,3 → 100,1 ms. Các lượt khác bản và khác quy trình này chỉ dùng làm bối cảnh. Bốn cặp phía trên kiểm soát cảnh và chỉ đổi kích thước bản đồ bóng. [Số đo #27](../anh-27/README.md#kết-xuất-phần-mềm)

### Đối chiếu trên Iris Xe

Bốn cặp chạy lại trên D3D11 với cùng thứ tự, chuỗi cảnh, lượt vẽ và số tam giác. Trung vị khoảng khung là 16,7 ms ở cả tám lượt. Tần số callback quanh 60 Hz giới hạn điều có thể suy ra về thời gian GPU. Bảng này chưa cho thấy lợi ích ổn định của 1024 trên Iris Xe.

| Cặp | FPS 2048 → 1024 | p95 khung 2048 → 1024 (ms) |
| --- | ---: | ---: |
| 1 | 57,44 → 60,01 | 16,8 → 16,8 |
| 2 | 60,01 → 60,00 | 16,7 → 16,8 |
| 3 | 60,00 → 60,00 | 16,7 → 16,7 |
| 4 | 60,00 → 60,00 | 16,7 → 16,7 |

## Dùng chung tài nguyên Mjölnir

Trên Sân tập 1A, mẫu đo thực hiện tám chu kỳ ném và thu mỗi lượt, lặp năm lượt. Một bộ kết xuất giữ mô hình cầm tay và mô hình dành cho cú lao, rồi đếm ID hình học và vật liệu của mô hình đang bay. Lượt trước dùng mô-đun tạo hình từ `3cf5a3b`, lượt sau dùng mô-đun đã tối ưu. Cả hai dùng cùng mô phỏng, đích ném và trình kết xuất.

| ID phân biệt mỗi tám lần ném | Trước | Sau |
| --- | ---: | ---: |
| Hình học | 112 | 14 |
| Vật liệu | 40 | 5 |

Cả năm lượt cho cùng kết quả, giảm 87,5% số ID phân biệt trong kịch bản này. Mỗi lần tạo mô hình lấy chung dữ liệu hình học và vật liệu, rồi có vị trí, góc xoay và trạng thái hiện riêng. Lần dọn mô hình cuối giải phóng các tài nguyên chung. Số ID đo mức tái sử dụng tài nguyên. Ảnh hưởng riêng đến FPS và Heap chưa được định lượng.

## Năm lượt chơi lại Varkha

Một trang cho mỗi cấu hình. Mỗi lượt dùng năm xung phím D, đi ngược bằng A giữa các xung và gửi chuột phải để ném hoặc thu. Vòng lặp thật tự chạy bước mô phỏng 60 Hz. Độ trễ đo từ `KeyboardEvent.timeStamp` tới lúc gọi xong `renderer.render` ở khung đầu tiên có tọa độ Keneji thay đổi. Cột **RAF kế** dùng thời điểm callback kế tiếp bắt đầu. Các mốc này bao gồm phần chờ trong trình duyệt và gửi lệnh vẽ. Chưa đo lúc màn hình hiện điểm ảnh hay độ trễ từ thiết bị nhập vật lý. FPS ở bảng này lấy theo khoảng giữa các lần gửi lệnh vẽ xong.

Heap V8 do CDP `Runtime.getHeapUsage` trả về. Lấy mẫu đang chơi ngay trước R, rồi lấy mẫu sau khi màn bắt đầu được vẽ lại và CDP yêu cầu gom rác. `n` là số khoảng khung trong mỗi lượt. Mỗi ô độ trễ gồm trung vị / p95 tính bằng ms. Với năm mẫu input trong một lượt, p95 là mẫu chậm nhất. Lượt 1 của Iris Xe có một mẫu chậm rõ rệt và được giữ trong bảng.

### SwiftShader · Bóng 2048

| Lượt | n | FPS | Khung (ms) | Input → vẽ (ms) | Input → RAF kế (ms) | Heap chơi → sau R và GC (MiB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 83 | 14,99 | 68,8 / 144,5 | 83,6 / 133,6 | 144,7 / 216,6 | 10,76 → 8,72 |
| 2 | 75 | 15,17 | 63,7 / 147,0 | 47,4 / 62,9 | 82,9 / 186,3 | 10,32 → 9,03 |
| 3 | 75 | 14,53 | 69,6 / 148,1 | 81,7 / 143,6 | 140,7 / 277,0 | 9,96 → 9,22 |
| 4 | 71 | 14,34 | 65,6 / 153,4 | 70,3 / 139,3 | 109,3 / 290,3 | 9,88 → 9,33 |
| 5 | 76 | 13,67 | 69,5 / 168,4 | 89,1 / 365,0 | 206,3 / 624,4 | 11,44 → 9,41 |

### SwiftShader · Bóng 1024

| Lượt | n | FPS | Khung (ms) | Input → vẽ (ms) | Input → RAF kế (ms) | Heap chơi → sau R và GC (MiB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 95 | 15,13 | 67,8 / 149,4 | 78,4 / 149,5 | 133,1 / 180,2 | 9,82 → 8,77 |
| 2 | 180 | 15,38 | 65,9 / 138,4 | 81,6 / 123,3 | 108,9 / 219,4 | 11,05 → 9,20 |
| 3 | 195 | 15,45 | 65,3 / 100,0 | 68,3 / 116,5 | 78,8 / 128,1 | 11,36 → 9,34 |
| 4 | 141 | 15,43 | 65,2 / 98,2 | 103,3 / 124,5 | 109,7 / 132,2 | 10,68 → 9,50 |
| 5 | 137 | 15,98 | 64,2 / 127,1 | 100,9 / 344,9 | 113,1 / 347,2 | 11,43 → 9,92 |

### Intel Iris Xe · D3D11 · Bóng 2048

| Lượt | n | FPS | Khung (ms) | Input → vẽ (ms) | Input → RAF kế (ms) | Heap chơi → sau R và GC (MiB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 204 | 58,07 | 16,7 / 20,1 | 34,8 / 354,7 | 44,8 / 364,0 | 10,69 → 8,80 |
| 2 | 186 | 60,04 | 16,7 / 18,9 | 23,0 / 32,6 | 32,5 / 45,6 | 10,86 → 9,10 |
| 3 | 172 | 59,92 | 16,6 / 19,3 | 9,1 / 26,6 | 21,5 / 38,3 | 10,78 → 9,34 |
| 4 | 178 | 59,98 | 16,7 / 19,2 | 11,3 / 24,5 | 22,3 / 35,3 | 10,73 → 9,51 |
| 5 | 175 | 59,95 | 16,6 / 19,4 | 9,3 / 24,4 | 21,0 / 38,0 | 10,65 → 9,59 |

Tổng cộng có 2.043 khoảng khung và 75 mẫu input trong các lượt chơi lại. Heap nền sau gom rác lần lượt là 8,40 MiB (SwiftShader 2048), 8,21 MiB (SwiftShader 1024) và 8,21 MiB (Iris Xe 2048). Sau mỗi R, bộ kết xuất giữ 104–105 hình học, cao nhất 109 khi đang chơi. Heap V8 sau gom rác tăng trong mẫu ngắn ở cả ba cấu hình. Cần lượt dài và ảnh chụp heap để xác định phần giữ lại. Bộ đếm hình học chỉ phản ánh tài nguyên Three.js đã đưa vào bộ kết xuất. CDP không tính bộ nhớ GPU trong JS Heap.

Các lượt chơi lại dùng phím và chuột tự động ở giai đoạn đầu trận. Số khung thay đổi theo thời gian tự động hóa xử lý từng lệnh. Dùng bốn cặp có chuỗi cảnh cố định ở trên để so sánh riêng bóng. Số đo Iris Xe phản ánh Chromium headless trên một máy, với lịch RAF xấp xỉ 60 Hz. Còn thiếu chơi dài trên trình duyệt hiển thị, PC cấu hình thấp khác, phân tích bộ nhớ dài hạn và độ trễ tới màn hình thực.

## Hồi quy và độ khó

HUD hiển thị cảnh báo khi vòng nứt cuối gây sát thương ở cả hai pha và xóa ngay khi vòng hết. Pha 1, vòng còn đỏ ở tick 344 và biến mất ở 345. Kịch bản vỡ giáp ở tick 1 cho vòng còn đỏ ở tick 391 và hết ở 392. Trong cả hai trường hợp, tư thế Varkha vẫn đang ra đòn tại tick cảnh báo biến mất. Các ca cũng kiểm tra cảnh báo nổ trễ trước và trong lúc nổ.

Thử đúng vị trí chạm rào `X 0 · Z 1,19` và vị trí dừng thông thường `Z 1,1899`. Hướng đi vào rào bị chặn và giữ 70 năng lượng. Hướng ra xa xem được vòng đáp, lao được và tốn 35. Khi rê chuột ra ngoài sân trong lúc giữ, vòng đáp ẩn và lời nhắc chuyển sang chọn điểm đáp.

Trên cả mốc `3cf5a3b` và nhánh #28, mô phỏng ném/thu đứng yên thua sau 12,6 giây với Varkha còn 1.253 HP. Bốn mẫu ném sát chân cũng thua ở tick 753, boss còn 1.259–1.286 HP. Kịch bản dùng lệnh di chuyển, hai cú lao, né sóng và áp sát phản công thắng sau 51,5 giây mô phỏng, Keneji còn 100 HP và 0 năng lượng. Đây là kết quả của đầu vào điều khiển theo trạng thái đòn trong bộ kiểm thử. Độ khó và độ rõ vùng báo cần thêm phản hồi từ người chơi.

`npm ci`, `npm run test:types`, `npm test` (50/50) và `npm run build` đạt trên Node 22.14.0. Trên Node 20.19.0, kiểm tra kiểu và 50 ca Node cũng đạt. Bản build có gói JS 714,90 kB, gzip 197,49 kB, và Vite cảnh báo kích thước vượt 500 kB. `@types/node` được khóa ở 20.19.43 để các ca dùng được khai báo API của dòng Node thấp nhất hỗ trợ. `tsconfig.tests.json` kế thừa cấu hình nghiêm ngặt của ứng dụng.

Chromium đi qua liên kết cả năm chế độ của bản đóng gói dưới đường dẫn `/ban-dong-goi/` ở 1366×768 và 1280×820. Các lượt dùng địa chỉ giao diện LAN từ chính máy đang phục vụ bản build, kiểm tra tải tài nguyên, HUD, ném, thu, Dash, Esc và R. Đứng yên trong trận Varkha dẫn tới thua với Varkha còn 1.650 HP. Nút **Tái đấu** vào ngay trận mới với Keneji 100 HP và 70 năng lượng.

Lượt trình duyệt dàn dựng kiểm tra màn thắng và tái đấu riêng. Khi bật **Giảm chuyển động**, lõi và sao dừng xoay, cổng dừng nhấp nháy, lõi vẫn mở theo vỡ giáp. Vòng nứt cuối pha 2 còn hiển thị ở tick 391 và biến mất cùng cảnh báo ở tick 392. Phản hồi chơi thử thủ công và kết nối LAN từ thiết bị thứ hai còn chờ.

## Cách chạy lại

Chạy ở thư mục dự án trên Node.js 20.19 trở lên trong dòng 20 hoặc từ 22.12. Cài Playwright và Chromium bên ngoài dự án hoặc dùng bản đã có. Mở một Vite riêng trên cổng trống.

```powershell
npm.cmd ci
npm.cmd run test:types
npm.cmd test
npm.cmd run build
git diff --check
npm.cmd run dev -- --host 127.0.0.1 --port 54928 --strictPort
```

Mở PowerShell khác ở cùng thư mục. `PLAYWRIGHT_28` trỏ tới thư mục mô-đun Playwright. Có thể bỏ biến nếu Node đã tìm được `playwright`. `ANH_28` nhận thư mục xuất cặp ảnh khi cần.

```powershell
$env:VITE_28_URL = 'http://127.0.0.1:54928/'
node scripts/do-hieu-nang.cjs --bong
node scripts/do-hieu-nang.cjs --mau-bua
node scripts/do-hieu-nang.cjs
node scripts/do-hieu-nang.cjs --nhe
node scripts/kiem-tra-trinh-duyet.cjs --dev
```

Ở Windows, thêm `--gpu` vào lệnh đo để yêu cầu D3D11. Lượt SwiftShader và lượt D3D11 in tên bộ kết xuất trước khi báo số liệu. Chạy các lượt tuần tự để tránh tranh tài nguyên. Khi đổi máy, ghi lại phiên bản trình duyệt, tên bộ kết xuất, chế độ nguồn và kích thước canvas.

Với bản đóng gói, mở riêng máy chủ preview. Có thể thay `127.0.0.1` bằng địa chỉ LAN của máy chủ trên máy thử. Chạy kiểm tra ở cửa sổ khác.

```powershell
npm.cmd run preview -- --host 0.0.0.0 --port 54929 --strictPort --base /ban-dong-goi/
```

```powershell
$env:BUILD_28_URL = 'http://127.0.0.1:54929/ban-dong-goi/'
node scripts/kiem-tra-trinh-duyet.cjs --build
```
