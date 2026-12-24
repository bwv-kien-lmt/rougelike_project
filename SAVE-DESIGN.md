# Thiết kế bản lưu cho Phase 2–3

Phase 2 lưu mốc vào phòng, trạng thái đã qua phòng và kết quả lượt. Phase 3 thêm tài nguyên vĩnh viễn, cấp nâng chỉ số, thần binh đã mở và tiến độ nhiệm vụ. Phạm vi này là thiết kế cho bản chơi đơn trên một trình duyệt. IndexedDB là phương án lưu tại máy. Xuất và nhập JSON phục vụ sao lưu thủ công.

## Cấu trúc và định danh

| Thành phần | Trường chính | Quy tắc |
| --- | --- | --- |
| Bản lưu | `format`, `schemaVersion`, `profileId`, `revision`, `contentVersion` | `format` là `keneji-save`, phiên bản lược đồ đề xuất ban đầu là `1`. `profileId` cấp một lần khi tạo hồ sơ. `revision` tăng sau mỗi lần ghi để phát hiện thao tác từ tab giữ dữ liệu cũ. `contentVersion` dùng cho danh mục phòng, quái, cửa, giá và thưởng. |
| Hồ sơ | `shards`, `upgrades`, `unlockedWeaponIds`, `selectedWeaponId`, `questProgress` | Số mảnh và cấp nâng là số nguyên trong giới hạn. Cấp nâng lưu theo mã ổn định. Chỉ số thực tế được tính từ danh mục, cấp nâng và trang bị. Phase 2 có thể tạo hồ sơ với số dư `0`, cấp mặc định và Mjölnir đã mở. |
| Lượt | `runId`, `status`, `seed`, `contentVersion`, `loadout`, `rooms`, `activeRoomId`, `hasFought` | Mỗi lượt mới có `runId` UUID riêng. Lưu bộ trang bị đầu lượt, danh sách phòng đã cấp, lựa chọn cửa và kết quả lượt. `status` gồm `active`, `won`, `lost`, `abandoned`. Giữ phiên bản nội dung của lượt cho đến khi kết thúc. |
| Phòng trong lượt | `roomId`, `templateId`, `seed`, `phase`, `entry`, `result` | Cấp `roomId` khi chọn cửa, lưu trước khi vào phòng. Mỗi lần gặp cùng bố cục có `roomId` riêng, còn `templateId` chỉ loại bố cục. `phase` là `entered` hoặc `cleared`. `entry` chứa HP và năng lượng khi vào. `result` chứa HP/năng lượng khi qua phòng và các cửa đã mở cho lần chọn kế tiếp. |
| Sổ giao dịch | `transactionId`, `kind`, `amount`, `runId`, `roomId` khi có, `revision` | Khóa `transactionId` duy nhất trong hồ sơ. Lưu thông tin đã áp dụng để trả lại kết quả khi thao tác được gửi lại. Số dư, sổ và mốc chơi nằm cùng một bản chụp có thể phục hồi. |

Nhiều đợt chung một phòng dùng chung `roomId`. Chơi lại phòng tiếp tục dùng mốc vào phòng và cùng định danh. Bắt đầu lượt mới cấp `runId` mới. Mọi lựa chọn đã hiện cho người chơi được lưu cùng mã cửa và nội dung thưởng, để tải lại ở màn chọn cửa vẫn thấy các lựa chọn cũ. Seed và các lựa chọn đã ghi giúp dựng lại bố cục, thành phần quái và trang bị của mốc. Khi mở giữa trận, dựng lại từ đầu phòng với HP và năng lượng ở mốc vào phòng. Đạn, bãi điện, vị trí từng thực thể và các bộ đếm chiến đấu được khởi tạo lại. Khi đã qua phòng, mở lại màn kết quả hoặc chọn cửa.

## Ghi mốc và nhận thưởng đúng một lần

Mỗi thao tác ghi đọc bản hiện hành trong giao dịch ghi, kiểm tra `profileId`, `revision` dự kiến, `runId`, `roomId` và trạng thái liên quan. Thao tác lặp với cùng mã đã ghi trả kết quả cũ nếu dữ liệu yêu cầu khớp. Mã trùng với dữ liệu khác là lỗi. Yêu cầu mới với `revision` cũ phải đọc lại mốc trước khi thử tiếp. Hiển thị đã nhận thưởng hoặc đã mua sau khi xác nhận ghi thành công.

| Sự kiện | Mã giao dịch ổn định | Hiệu ứng dự kiến ở Phase 3 |
| --- | --- | --- |
| Vượt phòng chiến đấu | `room-clear/<runId>/<roomId>` | Ghi `cleared` và kết quả phòng cùng với cộng 2 mảnh. Phòng nghỉ có thể ghi qua phòng mà không cộng mảnh chiến đấu. |
| Thắng boss | `boss-win/<runId>` | Cộng 4 mảnh một lần mỗi lượt thắng. Áp dụng trong giao dịch kết thúc lượt. |
| Kết thúc lượt đã giao chiến | `run-finish/<runId>` | Cộng 1 mảnh, ghi kết quả thắng hoặc thua. Chốt cùng thưởng phòng boss nếu phòng đó hoàn tất trong lần ghi này. Rời lượt có thể ghi `abandoned` và giữ tiền đã nhận, không cấp thưởng kết thúc. |

Thưởng phòng chiến đấu được ghi khi qua phòng. Lúc kết lượt, đối chiếu các phòng `cleared` với sổ và chỉ ghi khoản đủ điều kiện còn thiếu. Các mức 2, 4, 1 là đề xuất cân bằng nhất quán với kế hoạch. Thưởng theo cửa thuộc dữ liệu của phòng hoặc lượt. Nếu thưởng theo cửa thay đổi hồ sơ vĩnh viễn, ghi cùng lúc chốt cửa và dùng một mã giao dịch riêng gắn với lượt và phòng nguồn. Boon và tài nguyên chỉ dùng trong lượt, nếu bổ sung, hết hiệu lực khi đóng lượt.

Nhấn hai lần **Sang phòng** chỉ tạo một phòng kế tiếp. Kiểm tra phòng nguồn đang ở `cleared`, ghi lựa chọn cửa, phòng đích và `activeRoomId` trong cùng giao dịch. Nếu trình duyệt đóng trước khi giao dịch hoàn tất, bản lưu vẫn ở mốc trước. Nếu đã hoàn tất, lần mở sau thấy đúng mốc mới, số dư và sổ giao dịch tương ứng. Khi IndexedDB báo hết dung lượng hoặc lỗi ghi, giữ mốc trên đĩa và hiển thị tùy chọn thử lại hoặc xuất bản đã lưu. Hai tab tranh ghi được giải quyết bằng kiểm tra `revision` trong giao dịch.

## Mua nâng cấp và mở thần binh

Chỉ thực hiện mua ở khu chuẩn bị lượt. Xác thực mã và cấp đích trong danh mục, quyền mua, cấp hiện tại, giá của cấp cần mua và số dư. Trong một giao dịch, trừ mảnh, tăng cấp hoặc thêm mã vũ khí đã mở, ghi sổ và tăng `revision`. Mã mua gắn với hồ sơ, mã nâng cấp và cấp đích hoặc mã vũ khí. Thử lại cùng giao dịch vì mất phản hồi sẽ đọc lại kết quả đã ghi. Trang bị đã chọn phải nằm trong danh sách đã mở. Lượt mới chụp cấp nâng và trang bị khi bắt đầu.

Ví dụ, thua sau hai phòng đã vượt nhận `2 + 2 + 1 = 5` mảnh. Mua cấp máu đầu giá `3` để lại `2`. Nếu tải lại ngay sau lúc mua, vẫn còn `2` mảnh và cấp máu đã tăng đúng một lần. Giá mở thần binh thứ hai dự kiến là `12`.

## Phiên bản, bản lưu lỗi và phục hồi

1. Khi đọc từ IndexedDB hoặc nhập JSON, kiểm tra `format`, phiên bản, kiểu dữ liệu, giới hạn kích thước và giá trị. Kiểm tra mã đã đăng ký, định danh duy nhất, khóa thưởng tương ứng với lượt/phòng, trạng thái `activeRoomId` và tính nhất quán của sổ với số dư. Dữ liệu nhập chỉ được ghi khi toàn bộ bản chụp hợp lệ.
2. Với phiên bản cũ đã biết, di trú lần lượt theo từng phiên bản, kiểm tra lại sau mỗi bước và giữ bản nguồn trước khi ghi kết quả. Giữ các mã lượt, phòng và giao dịch trong khi di trú để lần đọc lại vẫn nhận ra thưởng đã ghi. Với phiên bản mới hơn hoặc danh mục chưa hỗ trợ, giữ nguyên tệp gốc và báo cần bản game phù hợp. Nếu danh mục của lượt cũ đã ngừng hỗ trợ, cần ánh xạ nội dung có kiểm thử hoặc cho người chơi xác nhận kết thúc lượt và giữ phần đã nhận.
3. Một giao dịch ghi bản hiện hành và giữ lại bản hợp lệ ngay trước đó. Khi đọc gặp bản hỏng, thử xác thực bản trước. Báo mốc phục hồi, cho xem chênh lệch về phòng và số mảnh nếu đọc được rồi mới thay thế. Khi cả hai bản lỗi, cho tải dữ liệu gốc để chẩn đoán, nhập bản sao hoặc xác nhận tạo hồ sơ mới. Việc đặt lại phải có xác nhận rõ ràng.
4. Xuất toàn bộ bản chụp hợp lệ, gồm tiến độ, số dư và sổ. Nhập hoặc phục hồi thay cả bản chụp sau khi sao lưu bản hiện hành còn đọc được. Cấp `revision` mới cao hơn mốc đang lưu để thao tác cũ không ghi tiếp. Phục hồi lùi cả sổ và số dư về cùng một mốc. Nếu chơi lại sau khi lùi mốc, tiền chỉ cộng theo các giao dịch trong bản chụp được phục hồi. Phục hồi này không hợp nhất giao dịch từ hai bản lưu.

Phase 2 cần kiểm thử tải lại ngay sau khi vào phòng, đang đánh, vừa qua phòng, đã chọn cửa, thắng và thua. Phase 3 cần kiểm thử từng nhánh thưởng, gọi lặp, tranh ghi từ hai tab, lỗi giữa giao dịch, mua lặp, di trú, nhập bản lỗi và lùi bản sao có sổ thưởng. DB, giao diện nhập/xuất, đồng bộ tài khoản và chơi nhiều người chưa nằm trong triển khai #24.
