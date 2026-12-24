# Keneji

Game hành động roguelite 3D trên trình duyệt PC. Keneji dùng Mjölnir để vượt qua những cổng không gian trên Trái Đất sau cuộc xâm lăng.

## Phase 1 · Bản thử chiến đấu

**3/10 phần đã tích hợp, gồm #1, #2 và #4.** Sân tập có Keneji, hai lượt Dash và ba đích tập. Bạn có thể di chuyển, ngắm và lướt né. Phần #3 sẽ bổ sung combo và Dash Strike để đánh các đích.

| Issue | Phần việc | Phụ trách | Tiến độ |
| --- | --- | --- | --- |
| [#1](https://github.com/bwv-kien-lmt/rougelike_project/issues/1) | Khởi tạo sân 3D và giao diện chung cho các module | Sol A | Hoàn thành |
| [#2](https://github.com/bwv-kien-lmt/rougelike_project/issues/2) | Điều khiển Keneji và hai lượt Dash | Sol B | Hoàn thành |
| [#3](https://github.com/bwv-kien-lmt/rougelike_project/issues/3) | Combo ba đòn và Dash Strike | Sol C | Sẵn sàng |
| [#4](https://github.com/bwv-kien-lmt/rougelike_project/issues/4) | Đích tập và xử lý sát thương, choáng | Sol D | Hoàn thành |
| [#5](https://github.com/bwv-kien-lmt/rougelike_project/issues/5) | Bàn giao 1A với hình ảnh Keneji và sân tập | Sol E | Chờ #3 |
| [#6](https://github.com/bwv-kien-lmt/rougelike_project/issues/6) | Ném, bẻ hướng thu Mjölnir và bãi điện | Sol C | Chờ #5 |
| [#7](https://github.com/bwv-kien-lmt/rougelike_project/issues/7) | Lao theo búa, trường điện và phản ứng khi trúng đòn | Sol B | Chờ #6 |
| [#8](https://github.com/bwv-kien-lmt/rougelike_project/issues/8) | Húc Giáp, tường cứng và vật cản yếu | Sol D | Chờ #5 |
| [#9](https://github.com/bwv-kien-lmt/rougelike_project/issues/9) | Gai Nhãn và loạt ba viên đạn nhẹ | Sol E | Chờ #5 |
| [#10](https://github.com/bwv-kien-lmt/rougelike_project/issues/10) | Tích hợp ba đợt chiến đấu và bàn giao Phase 1 | Sol A | Chờ #7, #8, #9 |

## Nhật ký bàn giao

- 24/12/2026 · Phần #1 đưa sân tập và hợp đồng module vào Phase 1. #2 và #4 có thể triển khai song song từ nền này.
- 24/12/2026 · Phần #4 dùng nền #1 để đặt hai đích cạnh nhau và một đích đứng xa. Mở sân để xem ba đích và thanh máu, nhấn `R` hoặc **Đặt lại sân** để khôi phục cả ba. Đích hồi đầy máu sau 2 giây mô phỏng kể từ khi cạn máu. Cần #2 và #3 để di chuyển và thử đánh bằng Dash Strike, sau đó #5 tích hợp trải nghiệm 1A.
- Phần #2 đưa hình mẫu Keneji, điều khiển và Dash vào sân. #3 có thể bắt đầu từ đầu vào chuột và sự kiện Dash của phần này.

Mỗi PR cập nhật phần việc tương ứng, cách trải nghiệm và giới hạn còn lại. Tổng kết sân tập sau #5 và Phase 1 sau #10. GPT-6.3-Astra review trước khi điều phối merge.

## Chạy sân tập

Cần Node.js 20.19 trở lên trong dòng 20, hoặc Node.js 22.12 trở lên, và trình duyệt máy tính hỗ trợ WebGL 2. Chạy tại thư mục repo.

```sh
npm ci
npm run dev
```

Mở `http://localhost:5173/` hoặc địa chỉ Vite in trong terminal. Với PowerShell có thể dùng `npm.cmd` thay cho `npm`. TypeScript, Vite và Three.js dùng phiên bản khóa trong `package-lock.json`. Sân được dựng từ hình học trong mã nguồn, nên trang chạy không cần tải tài nguyên hình ảnh hay âm thanh bên ngoài.

- Dùng `WASD` để di chuyển theo hướng màn hình. Rê chuột trên mặt sân để đổi hướng nhìn của Keneji, di chuyển vòng ngắm xanh và đọc tọa độ XZ. Khi con trỏ ra ngoài mặt sân, vòng ngắm ẩn đi.
- Nhấn `Space` để Dash theo hướng di chuyển, hoặc theo hướng nhìn khi đứng yên. Keneji có vòng và vệt xanh ngọc khi lướt. Số lượt còn lại hiện dưới sân. Hai cú cách nhau ít nhất 0,5 giây. Mỗi lượt tự hồi sau 1,5 giây tính từ lúc dùng.
- Chạm hoặc giữ chuột trái trên sân để thử đầu vào. Vòng vàng sáng hơn sau ngưỡng thử 180 ms. Chuột phải trên sân gửi lệnh phụ và khóa menu trình duyệt.
- Dùng thanh **Xoay**, **Độ nghiêng**, **Thu phóng** để đổi góc nhìn. Nút **Đặt lại** trong mục Camera khôi phục góc thử ban đầu. Góc và phép chiếu trực giao hiện tại dùng để thử bố cục trong lúc chờ ảnh tham khảo.
- Nhấn `Esc` để tạm dừng hoặc tiếp tục. Đổi tab hay chuyển sang cửa sổ khác sẽ dừng mô phỏng và hủy đầu vào đang giữ. Khi quay lại, nhấn **Tiếp tục** hoặc `Esc`.
- Nhấn `R` hoặc **Đặt lại sân** để đưa Keneji về giữa sân, nạp lại lượt né và khôi phục ba đích tập. Camera có nút đặt lại riêng.

Để mở bản đóng gói trên máy, chạy `npm run build`, rồi `npm run preview` và mở địa chỉ Vite in ra. Xem [hướng dẫn chơi](HUONG-DAN-CHOI.md) để thử camera và đặt lại các đích tập.

Keneji dùng hình mẫu tạm. Hiện chưa có đòn tấn công hoặc nguồn sát thương lên Keneji để trải nghiệm miễn sát thương trong Dash. Chưa thể mua nâng cấp trong sân.

## Tích hợp module

[Cấu hình chung](src/game/config.ts) khai báo nửa chiều rộng, nửa chiều sâu, điểm xuất phát, bước mô phỏng và thông số camera. Độ dài tính bằng mét, thời gian tính bằng giây, `facing` dùng radian quay quanh Y, góc 0 hướng `+Z`. Thực thể và vùng đánh nằm trên XZ tại `Y = 0`. [Kiểu dữ liệu chung](src/game/contracts.ts) độc lập với Three.js.

- [Vòng mô phỏng](src/game/simulation.ts) bước cố định 60 Hz. Mỗi bước xử lý lô lệnh đang chờ, chạy `step(dt)`, rồi chuyển sự kiện tới các module. Thứ tự trong từng lượt là người chơi, đòn đánh, đích tập. Lệnh phát trong một lượt được xử lý ở bước kế tiếp. Sự kiện phát từ `event()` cũng đợi lượt chuyển tiếp kế tiếp. Khi tạm dừng hoặc mất tiêu điểm, runtime bỏ điều khiển đang chờ và chuyển `input-cancelled` ngay. Các lệnh `attack` và `attack-ended` còn chờ, kể cả lệnh module gửi qua `GameContext` khi xử lý việc hủy đầu vào, giữ thứ tự và đợi mô phỏng chạy tiếp. Khi đặt lại sân, runtime hủy đầu vào, xóa toàn bộ lệnh và sự kiện còn chờ, xóa thực thể và đồng hồ rồi gọi `reset()` của mỗi module.
- **#2 · Người chơi và đầu vào.** Lấy Keneji bằng `getPlayer(state)`. `move.direction` là hướng trên XZ đã đổi từ trục màn hình và được module người chơi chuẩn hóa. `primary` gửi `pressed` và `released` với điểm ngắm tại từng cạnh, kèm `gesture` là `tap` hoặc `hold` khi nhả. Xóa thao tác đang chờ khi nhận `primary` với `phase: 'cancelled'`, `input-cancelled` hoặc `dash-started`. `dash-started` và `dash-ended` mang ID Keneji, riêng reset xóa cú lướt bằng vòng đời reset. #3 có thể đặt `player.dash.blocked` khi đòn 3 chưa vung xong. `damageTakenMultiplier` của Keneji bằng 0 trong Dash và 1 ngoài Dash. `upgradePlayerDash()` mở lượt thứ ba hoặc giảm khoảng chờ, giữ thời điểm hồi của các lượt đã dùng. [Module người chơi](src/modules/player.ts)
- **#4 · Đích tập và xử lý trúng.** [Module đích tập](src/modules/targets.ts) xét giao nhau giữa bán kính đích và vùng tròn hoặc capsule của `attack` trên XZ, tính cả chạm biên. Mỗi lần ra đòn dùng một mã riêng. #3 dùng lại mã đó cho mọi mẫu của cùng đòn và gửi `attack-ended` sau mẫu cuối hoặc khi hủy đòn. Mỗi đích chỉ nhận một lần trúng cho mã đó, kể cả khi nhận mẫu ở các bước khác nhau hoặc hồi sinh lúc đòn còn hiệu lực. `hit` báo lượng HP thực mất, loại tác động và thời lượng choáng từ đòn. Khi cạn máu, đích phát thêm `entity-defeated`. Đòn nặng ngắt tư thế lấy đà mô phỏng của đích, và cả hai loại tác động có thể truyền `stunSeconds`. Đích nháy sáng khi trúng, có dấu vàng xoay khi choáng và hạ xuống khi cạn máu. #3 cung cấp sát thương, thời lượng choáng và vùng đập của Dash Strike qua hợp đồng `attack` sẵn có.
- **#3 · Đòn đánh.** [Điểm gắn đòn đánh](src/modules/attacks.ts) nhận lệnh và sự kiện từ #2, gửi `attack` và `attack-ended` cho #4. Mỗi lần ra đòn dùng một mã riêng.
- **Hiển thị thực thể.** [Bộ gắn view](src/view/entities.ts) nhận factory theo `EntityKind`. View trả `root` dạng `Object3D`, có thể triển khai `update()` và `dispose()`. Runtime tự đồng bộ vị trí, hướng và vòng đời theo `state.entities`. Đặt hiệu ứng, độ cao và các mesh con dưới `root`. Module giữ trạng thái riêng theo ID khi cần thêm dữ liệu ngoài kiểu `GameEntity` chung.

## Tài liệu thiết kế

- [Kế hoạch roguelite web](KE-HOACH-ROGUELITE-WEB.md)
- [Đặc tả chiến đấu Keneji Phase 1](PHASE-01-KENEJI.md)
- [Phân công Phase 1](PHASE-01-PARTS.md)
- [Hướng dẫn chơi](HUONG-DAN-CHOI.md)
