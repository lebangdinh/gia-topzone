# Giá TopZone 351

[Phân tích nâng cao](https://lebangdinh.github.io/gia-topzone/) · [Tra nhanh](https://lebangdinh.github.io/gia-topzone/nhanh.html)

## Dùng tại quầy

1. Mở Tra nhanh. Kiểm tra ngày giờ từng nguồn, chọn nhóm hàng hoặc tìm theo tên, mã sản phẩm. Dấu gạch ngang biểu thị thiếu giá.
2. Chọn dòng để xem giá niêm yết và khuyến mãi. Chọn kênh bán, nhập số lượng và khoản giảm thêm cho cả đơn rồi sao chép báo giá.
3. Bấm sao để theo dõi. Mở chi tiết, chọn Lịch sử và cảnh báo, nhập giá TopZone mục tiêu. Theo dõi cảnh báo trong trang khi cập nhật. Cấu hình chu kỳ trong Điều khiển.
4. Để tạo ảnh, chọn một sản phẩm hoặc lọc danh sách rồi bấm Tạo ảnh & bài đăng. Chọn tối đa 6 dòng đầu, chọn kênh, sửa tiêu đề, thêm logo và tải PNG. Chỉ sản phẩm có giá tại kênh đã chọn xuất hiện.
5. Để kiểm tra chênh lệch, lấy giá TopZone trừ giá thấp nhất của các nguồn còn lại cùng mã. Nếu một nguồn có nhiều dòng cùng mã thì Tra nhanh lấy giá thấp nhất của nguồn đó.

## Dữ liệu và phân tích

- Trong Nâng cao, mở Điều khiển để nhập file giá ERP. Nhập nhiều ngày để dùng So sánh, Lịch sử và Xu hướng. Nhấn Ctrl+K để tìm chức năng. Dùng Kho & khuyến mãi để kiểm tra tồn và phiếu mua hàng.
- Trong Tra nhanh, chọn Giá siêu thị để nhập Excel giá mẫu 58, 97, 81 hoặc bảng mã, giá bán, tên, giá niêm yết, khuyến mãi. Tồn kho đọc các cột mã siêu thị, siêu thị, mã sản phẩm, tên sản phẩm, tình trạng và số lượng tồn. Chỉ đọc trang tính đầu tiên. Lưu mã sản phẩm dưới dạng văn bản. Kiểm tra số dòng trước khi thay dữ liệu.
- Hai giao diện lưu riêng dữ liệu trên trình duyệt. Tra nhanh lưu 31 mốc gần nhất khi nguồn thay đổi. Dùng Điều khiển để sao lưu trước khi xóa dữ liệu duyệt web. Không đưa giá ERP, file tồn, bản sao lưu hoặc mã truy cập vào repo.
- Nguồn giao diện nâng cao và giá tham khảo từ [dohung712/giaweb](https://github.com/dohung712/giaweb). Thời gian cập nhật phụ thuộc nguồn công khai. Phiên bản này dùng dữ liệu tồn nhập tại máy. Không kết nối kho ERP của trang gốc.
- GitHub Pages phục vụ tệp tĩnh từ nhánh main, thư mục gốc. Các API máy cục bộ, tự quét ERP và đồng bộ nội bộ cần dịch vụ riêng. Đăng tự động và lấy kết quả thực từ Facebook cần quyền quản lý Trang và kết nối riêng. Kiểm tra nội dung và quyền trước khi bật tự động hóa.
