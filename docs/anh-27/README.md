# Kiểm chứng Giao lộ Khe Nứt

Ảnh chụp từ Chromium với góc mặc định 22°/55° và thu phóng 100%.

| Cảnh | Ảnh |
| --- | --- |
| Pha 1, húc đã khóa hướng | [1366×768](pha-1-huc.jpg) |
| Pha 2, vỡ giáp **dàn dựng** | [1366×768](pha-2-vo-giap.jpg) |
| Pha 2, vòng nổ trễ **dàn dựng** | [1366×768](pha-2-no-tre.jpg) |
| Pha 2, vết nứt **dàn dựng** | [1366×768](pha-2-vet-nut.jpg) |
| Pha 2, báo bổ chấn động **dàn dựng** | [1366×768](pha-2-vong-chan-dong.jpg) · [1280×820](pha-2-vong-chan-dong-1280.jpg) |
| Pha 2, sóng chấn động đang lan **dàn dựng** | [1366×768](pha-2-song-dang-lan.jpg) |
| Pha 2, lõi mở **dàn dựng** | [1366×768](pha-2-loi-mo.jpg) |

Chương trình kiểm tra gửi một đòn mẫu để Varkha chạm mốc 825 HP. Sau đó mô phỏng chạy từng bước để chụp đúng thời điểm hiện vùng báo, nổ trễ, sóng lan và lõi mở. Các ảnh sau đòn mẫu có nhãn trên sân. Đường ném, Dash, tạm dừng và đặt lại được thử riêng bằng chuột và bàn phím với vòng lặp bình thường.

## Cách chạy lại

Chạy ở thư mục gốc. Dùng bản Playwright và Chromium đã cài trên máy. Đổi đường dẫn Playwright theo nơi cài và chọn một cổng trống cho Vite.

```powershell
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 54927 --strictPort
```

Mở một PowerShell khác ở cùng thư mục.

```powershell
$env:PLAYWRIGHT_27 = 'C:/Users/kien.lmt/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright'
$env:VITE_27_URL = 'http://127.0.0.1:54927'
node docs/anh-27/kiem-tra.cjs --pictures --smoke --bench
npm.cmd test
npm.cmd run build
git diff --check
```

`--pictures` cập nhật ảnh, kiểm tra vùng báo ở cả hai kích thước, hiệu ứng trúng và nhiễm điện, giảm chuyển động và đặt lại năm lần. Bộ đếm bộ kết xuất giữ ở 106 hình học qua năm lần đặt lại liên tiếp trong mỗi khung kiểm tra. `--smoke` chạy Sân tập 1A, Húc Giáp, Gai Nhãn, Võ đài 1B và Varkha ở 1366×768 lẫn 1280×820. Mỗi lượt kiểm tra HUD vừa trong khung, một ô máu Keneji, một ô báo đòn và bốn góc sân nằm trong canvas. Mép chiếu gần nhất của sân Varkha cách biên canvas 18 px ở 1366×768 và 20 px ở 1280×820.

## Kết xuất phần mềm

Kết quả từ một lượt Chromium headless trên Windows với ANGLE SwiftShader (Vulkan Subzero), DPR 1, khung 1366×768 và canvas xấp xỉ 1030×516. `--bench` dùng mô hình và sân mặc định của `main` tại `262943a` ở lượt trước, rồi dùng mô hình và sân #27 ở lượt sau. Hai lượt dùng cùng mô phỏng và HUD. Mỗi lượt làm nóng 30 khung rồi đo 112 khung, mỗi khung tiến một bước mô phỏng. Lượt vẽ và tam giác tính cả lượt bóng. Thời gian cập nhật và vẽ kết thúc khi `gl.finish()` trả về. Khoảng khung lấy từ 111 chênh lệch dấu thời gian `requestAnimationFrame`. Trung vị và p95 lấy ở vị trí `floor(n × 0,5)` và `floor(n × 0,95)` trên dãy tăng dần, đếm từ 0.

| Chỉ số | `main` trung vị / p95 | #27 trung vị / p95 |
| --- | ---: | ---: |
| Lượt vẽ | 542 / 544 | 268 / 270 |
| Tam giác | 11.431 / 11.435 | 16.147 / 16.151 |
| Cập nhật và vẽ đồng bộ | 4,7 / 10,4 ms | 4,0 / 8,1 ms |
| Khoảng giữa hai khung trình duyệt | 83,3 / 133,4 ms | 66,6 / 100,0 ms |

Lượt vẽ trung vị giảm khoảng 51% và số tam giác trung vị tăng khoảng 41% trong lượt đo này. Còn thiếu số liệu trên GPU thật và cấu hình thấp. `npm.cmd run build` thành công với cảnh báo gói JavaScript vượt 500 kB.
