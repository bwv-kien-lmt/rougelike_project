# Keneji · Lưu tiến độ chơi đơn ngoại tuyến

Đây là kế hoạch cho Phase 2–3. Bản thử Phase 1.5 chưa có hệ thống lưu.

## Người chơi giữ được gì?

| Dữ liệu | Khi thua hoặc mở lại game |
| --- | --- |
| Nguyên liệu đã nhận | Giữ số dư sau khi trừ chi phí mua nâng cấp. |
| Nâng cấp vĩnh viễn | Giữ cấp đã mua. Game tính chỉ số từ cấp và bảng thông số gốc để tránh cộng dồn khi tải lại. |
| Thần binh đã mở | Thêm mã vũ khí vào bản lưu khi tính năng mở khóa ra mắt. |
| Phòng, vị trí, HP hiện tại, năng lượng, boon và tiền tạm thời | Bắt đầu lại theo quy tắc của lượt mới. |

Ví dụ, Keneji nhặt 12 nguyên liệu rồi thua. Giả sử lần nâng máu tối đa lên cấp 1 tốn 5 nguyên liệu. Mức giá này chỉ minh họa phép trừ khi lưu số dư. Khi mở lại game, người chơi còn 7 nguyên liệu và nâng cấp máu cấp 1. Tải lại lần nữa vẫn giữ nguyên hai giá trị đó.

## Cách lưu tối giản

- **Phase 2A.** Giữ phòng và phần thưởng của lượt hiện tại trong bộ nhớ. Sau khi chọn cửa, đánh dấu đã nhận để thao tác lặp không cộng thưởng lần nữa. Đóng hoặc tải lại trang sẽ kết thúc lượt.
- **Phase 3.** Dùng một khóa `keneji.progress` trong `localStorage`, chứa một bản JSON gồm phiên bản định dạng, số dư từng loại nguyên liệu và cấp từng nâng cấp. Chỉ ghi khi các giá trị này thay đổi.
- Khi nhận nguyên liệu, ghi số dư mới ngay. Nếu trận kết thúc có thưởng riêng, chỉ cộng phần thưởng mới. Màn tổng kết chỉ hiển thị phần đã nhận.
- Khi mua nâng cấp, kiểm tra đủ nguyên liệu và chưa đạt cấp tối đa. Ghi số dư mới cùng cấp mới trong một lần, sau đó mới xác nhận giao dịch.
- Nếu chưa từng lưu, dùng giá trị ban đầu. Nếu bản lưu hỏng, phiên bản lạ hoặc trình duyệt từ chối ghi, thông báo rõ cho người chơi. Giữ bản cũ và không tự ghi đè bằng dữ liệu mặc định.

## Chơi khi không có Internet

Bản phát hành dự kiến đi kèm mã game và tài nguyên trên máy. Mở game từ cùng một địa chỉ cục bộ cố định, gồm cả cổng, trên cùng hồ sơ trình duyệt. Không cần tài khoản hay máy chủ trực tuyến. Tách kiểm tra mở game ngoại tuyến khỏi kiểm tra lưu dữ liệu.

Xóa dữ liệu trang có thể làm mất tiến độ. Hồ sơ hoặc địa chỉ khác có vùng lưu riêng. Có thể bổ sung xuất và nhập tệp sao lưu nếu người chơi cần chuyển máy.

## Kiểm tra trước khi bàn giao

- [ ] Chạy ví dụ 12 → 7 nguyên liệu, thua trận, mua nâng cấp, đóng và mở lại hai lần.
- [ ] Nhận thưởng rồi thoát giữa phòng. Khi mở lại, giữ nguyên liệu đã nhận và bắt đầu lượt mới.
- [ ] Bấm chọn cửa hai lần, mua khi thiếu nguyên liệu và thử ghi khi bộ nhớ bị chặn. Không nhân đôi thưởng hoặc trừ nguyên liệu khi mua thất bại.
- [ ] Sau khi cài bản phát hành, ngắt Internet trước khi khởi động. Chơi, nâng cấp rồi mở lại khi vẫn ngoại tuyến.
