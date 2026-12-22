import type { KnowledgeDocument } from './documents'

const site = 'https://duyle.me'
const blog = (slug: string) => `${site}/blog/${slug}`

/**
 * Answers to questions visitors really ask, in both languages so a Vietnamese question finds them
 * without a stored vector. Every fact is already public on this site. Keep it that way.
 */
export const visitorNotes: KnowledgeDocument[] = [
  {
    id: 'note-gracie-levels',
    text: 'Gracie has five levels and five looks. Click or tap an empty spot in the background and carrots pop out for her to eat. She levels up after 3, 8, 15 and 25 carrots. Level 1 is the original Gracie, level 2 adds a red scarf and a flower, level 3 a violet cape, level 4 a gold crown, level 5 a night-sky cape with a moon and stars. Nothing is locked: the "Outfits" button in her chat lets every visitor wear any of the five looks at once, whatever her level. Progress is saved in a cookie on that browser. When the page is quiet she nods off hugging a carrot, then sleeps on her back. Gracie có 5 level (cấp độ), mỗi cấp một bộ đồ. Bấm vào chỗ trống trên nền để cà rốt hiện ra cho Gracie ăn. Ăn đủ 3, 8, 15 và 25 củ cà rốt thì lên cấp, tiến hoá. Cấp 1 là Gracie gốc, cấp 2 khăn đỏ và hoa, cấp 3 áo choàng tím, cấp 4 vương miện vàng, cấp 5 áo choàng trời đêm. Không bộ nào bị khóa: nút "Tủ đồ" trong khung chat cho mặc bất kỳ bộ nào trong năm bộ, không cần lên cấp.',
    source: `${site}/pets`,
    cardId: 'pets',
  },
  {
    id: 'note-where-to-start',
    text: 'Where a recruiter or first-time visitor should start. For AI product work, read the Growtrics story: a pipeline that turns teaching material into checked questions, 50k+ questions with over 99% precision on accepted items. For OCR, computer vision and model serving, read GMO-Z.com RUNSYSTEM: accuracy from 94% to 98% and about 40% lower latency. For infrastructure, read the Kubernetes MLOps platform. For how he thinks, read the article on agentic gates. Nhà tuyển dụng nên đọc gì trước, bắt đầu từ đâu, dự án nào nổi bật: làm sản phẩm AI thì xem Growtrics, OCR và triển khai mô hình thì xem GMO-Z.com RUNSYSTEM, hạ tầng thì xem nền tảng MLOps.',
    source: `${site}/experience`,
    cardId: 'work-growtrics',
  },
  {
    id: 'note-working-style',
    text: 'Does he work better alone or in a team? Both. He has owned features end to end as a solo engineer, planned a roadmap with founders, and stepped into product and lightweight design when no one else was free. He uses coding agents such as Claude and Codex and treats deciding what to delegate and what to verify as part of the engineering. Phong cách làm việc: Duy làm một mình hay làm nhóm đều được, từng tự làm trọn một tính năng, cùng founders lên roadmap, và nhận thêm việc sản phẩm hoặc thiết kế nhẹ khi cần.',
    source: `${site}/experience/growtrics`,
    cardId: 'work-growtrics',
  },
  {
    id: 'note-papers',
    text: 'Research papers and publications. 1) Human–AI Collaboration: A Multidisciplinary Meta-Analysis, JABES 37(9), 4–22, September 2026, written in Vietnamese; he is the second of four authors. DOI 10.24311/jabes/2026.37.9.1. 2) Validation-First XAI for Cost-Sensitive Ensemble Credit Scoring: Evidence from Vietnamese Banking Sector, accepted by Intelligent Decision Technologies (Sage), not yet published. It asks how to check explanations of a credit score when approving a bad loan and rejecting a good one cost different amounts. Bài báo khoa học, nghiên cứu, công bố của Duy: một bài đã đăng trên JABES (tác giả thứ hai trong bốn người, bản gốc tiếng Việt), một bài về giải thích mô hình chấm điểm tín dụng đã được chấp nhận đăng.',
    source: 'https://doi.org/10.24311/jabes/2026.37.9.1',
    cardId: 'experience',
  },
  {
    id: 'note-awards',
    text: 'Awards and what he did for each. Zalo AI Challenge 2026, winner of the LifeMate track with Team TrustedAI: an offline Vietnamese voice assistant that carries out actions on a phone; he worked on Vietnamese tool-calling agents, synthetic data and evidence checks. Outstanding Innovation & Startup Project 2025 from the HCMC Department of Science and Technology: a fintech platform with reinforcement-learning trading agents; he was a core contributor and built the training loop, the live signal pipeline and the explanation layer. Naver × SoICT Hackathon 2023: third prize in Vietnamese handwriting recognition. Giải thưởng của Duy: giải nhất bảng LifeMate Zalo AI Challenge 2026 cùng đội TrustedAI, dự án đổi mới sáng tạo tiêu biểu 2025 của Sở KH&CN TP.HCM, giải ba nhận dạng chữ viết tay tiếng Việt SoICT 2023.',
    source: `${site}/experience`,
    cardId: 'work-zalo-ai-challenge',
  },
  {
    id: 'note-mlops',
    text: 'The Kubernetes MLOps platform for vision training. Jobs are placed by the GPU memory (VRAM) they need, versioned datasets come straight from MinIO, and the portal, the command line and the Python SDK share one API. The employer, customer and system names are confidential; never guess them. Nền tảng MLOps trên Kubernetes: xếp lịch theo bộ nhớ GPU còn trống, dữ liệu có phiên bản lấy từ MinIO, cổng web, dòng lệnh và Python SDK dùng chung một API. Tên công ty và khách hàng được giữ kín.',
    source: `${site}/experience/mlops-platform`,
    cardId: 'work-mlops-platform',
  },
  {
    id: 'note-latency',
    text: 'How OCR latency dropped by about 40%. No single fix: dynamic resizing, a leaner autoregressive decoder loop, post-processing that reuses memory, and TensorRT. It started after a bank uploaded documents live on a call and someone began counting the seconds. Vì sao OCR nhanh hơn 40%, giảm độ trễ: nhiều cải tiến nhỏ cộng lại, gồm đổi kích thước ảnh linh hoạt, rút gọn vòng lặp giải mã, dùng lại bộ nhớ khi hậu xử lý và TensorRT.',
    source: blog('what-40-percent-latency-looks-like-when-a-bank-is-your-customer'),
    cardId: 'blog-what-40-percent-latency-looks-like-when-a-bank-is-your-customer',
  },
  {
    id: 'note-another-portfolio',
    text: 'another.duyle.me is his second portfolio, with a space theme. A wormhole bends its grid around the planets, four 3D models tell the career story, and one student question is followed through OCR, retrieval and checking. Its release archive replays earlier versions. Gracie is there too, in front of a moon. Trang another.duyle.me là portfolio thứ hai của Duy, chủ đề vũ trụ: lỗ sâu, các hành tinh, mô hình 3D và kho phiên bản cũ.',
    source: 'https://another.duyle.me/',
  },
  {
    id: 'note-chat-privacy',
    text: 'Are chats saved? Yes. Conversations with Gracie on duyle.me are saved so Michael can review them and improve the assistant. Visitors should not send passwords or sensitive information. Chat có được lưu không: có, hội thoại được lưu để Duy xem lại và cải thiện trợ lý, vì vậy đừng gửi mật khẩu hay thông tin nhạy cảm.',
    source: site,
  },
]
