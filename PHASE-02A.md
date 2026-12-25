# Phase 2A · Hành trình qua hai phòng

**Mục tiêu.** Mở chế độ Hành trình tại `?encounter=run`. Người chơi dọn một phòng, chọn một trong hai cổng có thưởng rồi chiến đấu ở phòng thứ hai. Giữ năm chế độ cũ để luyện tập riêng. Chỉ giữ lượt đang chơi trong bộ nhớ.

## Một lượt chơi

1. Bắt đầu ở **Trạm tiền tiêu** với 100/100 HP, 70 năng lượng và hai lượt Dash. Đối mặt một Húc Giáp và một Gai Nhãn. Dùng rào yếu và tường cứng để né hoặc dẫn dụ quái.
2. Khi đã hạ hết quái và không còn đạn nguy hiểm, dừng chiến đấu và hiện hai cổng. Chọn bằng chuột hoặc phím 1/2. Cả hai đều nạp đầy 70 năng lượng, trả búa về tay và làm mới các lượt Dash. Lựa chọn có hiệu lực ngay một lần.
3. Phòng 2 là **Khu phong tỏa**. Đổi bố cục và đội hình theo lựa chọn. Có thời gian đọc tình huống trước khi giao tranh. Vượt phòng 2 để thắng. Nếu HP về 0 ở bất kỳ phòng nào thì thua, kể cả lúc hạ quái cuối.
4. Màn kết quả ghi rõ phòng đã đến và thưởng đã chọn. Chơi lại, nhấn R hoặc tải lại đều bắt đầu từ phòng 1 và xóa thưởng cũ. Không thể chơi lại riêng từng phòng để nhận thêm thưởng.

| Phím | Cổng | Hiệu lực đến hết lượt | Đội hình ở phòng 2 |
| --- | --- | --- | --- |
| 1 | Sinh lực | Cộng 25 HP hiện tại và 25 HP tối đa | Hai Húc Giáp, một Gai Nhãn |
| 2 | Bước sấm | Thêm một lượt Dash, tối đa ba. HP giữ nguyên | Một Húc Giáp, hai Gai Nhãn |

Ví dụ, nếu Keneji còn 48/100 HP và 0 năng lượng, cửa Sinh lực đưa cậu vào phòng 2 với 73/125 HP và hai Dash. Cửa Bước sấm cho 48/100 HP và ba Dash. Cả hai cho 70 năng lượng. Hai mức thưởng và đội hình là thông số chơi thử. Dash vẫn cách nhau tối thiểu 0,5 giây và từng lượt hồi sau 1,5 giây.

## Ghép bộ điều khiển lượt

- `createRun()` tạo một bộ điều khiển cho mỗi chế độ Hành trình. `status()` trả về bản chụp chỉ đọc gồm phòng, trạng thái, thưởng, HP, HP tối đa, giới hạn Dash và `choiceId`. HP là giá trị lúc vào phòng hoặc kết thúc phòng. HUD trong trận đọc HP trực tiếp từ mô phỏng.
- `begin()` chuyển từ giới thiệu sang chiến đấu. Khi mô phỏng báo kết quả, tạm dừng, bỏ thao tác đang chờ rồi gọi `finish(result, hp)` một lần. Nếu HP bằng 0, bộ điều khiển ghi thua kể cả khi kết quả dọn quái đến cùng lúc. Dọn phòng 1 mở lựa chọn, dọn phòng 2 kết thúc với kết quả thắng.
- Chỉ truyền `choiceId` cho giao diện cổng khi trạng thái là `choice`. `choose(reward, choiceId)` xác nhận lựa chọn và chuyển sang giới thiệu phòng 2 trong cùng một lần gọi. Chỉ đặt lại mô phỏng nếu thao tác trả về `true`. Khi mô phỏng dựng phòng, dùng bản chụp mới để áp dụng HP và giới hạn Dash, nạp đủ 70 năng lượng, làm mới Dash và đưa búa về tay.
- Khi chơi lại, gọi `run.reset()` trước khi đặt lại mô phỏng. Mỗi lần đặt lại cấp mã lựa chọn mới trong bộ điều khiển đó, nên thao tác còn sót lại từ lượt cũ bị từ chối. Phòng mới chờ người chơi chủ động bắt đầu.

## Phân công và thứ tự ghép

- [#38](https://github.com/bwv-kien-lmt/rougelike_project/issues/38) · Sol A · Luật hai phòng và nhận thưởng một lần.
- [#39](https://github.com/bwv-kien-lmt/rougelike_project/issues/39) · Sol B · Hai phòng chiến đấu và chuyển phòng sạch.
- [#40](https://github.com/bwv-kien-lmt/rougelike_project/issues/40) · Sol C · Cổng 3D và giao diện chọn phần thưởng.
- [#41](https://github.com/bwv-kien-lmt/rougelike_project/issues/41) · Sol D · Ghép chế độ Hành trình 2A, HUD và điều khiển.
- [#42](https://github.com/bwv-kien-lmt/rougelike_project/issues/42) · Sol E · Kiểm thử tích hợp và bàn giao Phase 2A.

Sol A, B, C phát triển song song. Sol D ghép sau khi ba phần đầu vào main. Sol E kiểm chứng bản tích hợp. Mỗi phần có kiểm thử và cập nhật README, GPT-6.3-Astra duyệt phiên bản cuối của từng PR trước khi điều phối ghép.

#41 nối chế độ `?encounter=run` với HUD, điều khiển và cổng chọn thưởng. #42 kiểm thử cả sáu chế độ và hai nhánh Hành trình trên Chromium, bổ sung ca giữ Space qua lúc hiện cổng và sửa phản hồi trỏ cổng khi đổi camera bằng bàn phím. [Hướng dẫn chơi](HUONG-DAN-CHOI.md#hành-trình-2a--qua-hai-phòng) · [Bằng chứng và cách tái hiện](docs/kiem-tra-42/README.md)

## Tiêu chí bàn giao

- Chọn được cả hai cửa. Trước khi dọn phòng, bấm liên tiếp, giữ phím, mất tiêu điểm hoặc thao tác từ lượt cũ đều không thể nhận sai hay nhận thêm thưởng.
- Không còn đạn, vệt đòn, bãi điện, vật cản cũ hay thao tác chờ từ phòng trước. Không hồi năng lượng giữa các đợt cùng phòng. HP chỉ tăng nếu chọn đúng thưởng.
- Kiểm tra thắng, thua, tạm dừng, chơi lại và tải lại. Thử cả sáu chế độ ở 1366×768 và 1280×820. Kiểm tra kiểu, bộ kiểm thử, build và hình ảnh trên trình duyệt.
- Phase 2B mở rộng khu vực và quái. Phase 3 lưu nguyên liệu, cấp nâng vĩnh viễn và vũ khí đã mở theo [thiết kế chơi đơn](SAVE-DESIGN.md). Phase 2A chưa triển khai bản lưu hoặc boon.
