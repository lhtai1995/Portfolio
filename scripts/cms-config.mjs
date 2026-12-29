// The editor at /admin (Sveltia CMS). It is a static page: it talks to GitHub
// straight from the browser, so there is no server and nothing to pay for.
import { promises as fs } from "node:fs";
import path from "node:path";

const REPO = "lhtai1995/Portfolio";
const text = (name, label, extra = {}) => ({ name, label, widget: "string", ...extra });
const area = (name, label, extra = {}) => ({ name, label, widget: "text", ...extra });
const group = (name, label, fields, extra = {}) => ({ name, label, widget: "object", collapsed: true, fields, ...extra });
const list = (name, label, item, extra = {}) => ({ name, label, widget: "list", ...(Array.isArray(item) ? { fields: item } : { field: item }), ...extra });
const fixed = (n) => ({ min: n, max: n, allow_add: false, allow_remove: false });
const seo = group("seo", "SEO (tiêu đề tab và mô tả trên Google)", [text("title", "Tiêu đề"), area("description", "Mô tả")]);
const width = { name: "width", label: "Độ rộng", widget: "select", default: "full", options: [
  { label: "Cả hàng", value: "full" }, { label: "1/2 hàng", value: "half" }, { label: "1/3 hàng", value: "third" }] };
const alt = text("alt", "Mô tả ngắn (cho Google và người khiếm thị)", { required: false });

export const config = (branch = "main") => ({
  load_config_file: false,
  backend: { name: "github", repo: REPO, branch, auth_methods: ["token"] },
  app_title: "Tai Lam Portfolio",
  site_url: "https://www.lamhuutai.com",
  media_folder: "public/uploads",
  public_folder: "/uploads",
  slug: { encoding: "ascii", clean_accents: true },
  media_libraries: { default: { config: { max_file_size: 40_000_000, slugify_filename: true } } },
  collections: [
    {
      name: "projects", label: "Dự án", label_singular: "Dự án", icon: "work",
      description: "Kéo thả để đổi thứ tự. Trang Work hiện tất cả, Home hiện 3 dự án đầu tiên có bật “Recent work”.",
      folder: "content/projects", extension: "json", format: "json", create: true, reorder: true,
      slug: { template: "{{title}}", editable: true }, preview_path: "work/{{slug}}", summary: "{{title}} · {{category}} · {{year}}", thumbnail: "cover",
      media_folder: "/public/uploads/{{slug}}", public_folder: "/uploads/{{slug}}",
      fields: [
        text("title", "Tên dự án"),
        { name: "draft", label: "Ẩn khỏi web", widget: "boolean", default: false, required: false },
        { name: "recent", label: "Recent work (hiện ở Home)", widget: "boolean", default: false },
        text("category", "Category", { hint: "Ví dụ: Agency, Technology" }),
        text("role", "Role", { default: "UI/UX Designer & Developer" }),
        text("year", "Year"),
        area("description", "Giới thiệu"),
        text("link", "Link Live view", { required: false, hint: "Bỏ trống nếu không có, nút Live view sẽ tự ẩn" }),
        { name: "color", label: "Màu chính", widget: "color", default: "#0099ff" },
        { name: "cover", label: "Ảnh cover (tỉ lệ 4:3)", widget: "image" },
        { name: "highlights", label: "4 hình vuông cho Home", widget: "list", required: false, max: 4, field: { name: "image", label: "Hình", widget: "image" }, hint: "Chỉ cần khi bật Recent work. Tối thiểu 400×400." },
        {
          name: "blocks", label: "Gallery", label_singular: "khối", widget: "list", collapsed: true,
          hint: "Kéo thả để sắp xếp. Hàng gồm: 1 khối cả hàng, 2 khối 1/2 hoặc 3 khối 1/3.",
          types: [
            { name: "image", label: "Hình", widget: "object", summary: "Hình · {{width}}", fields: [{ name: "file", label: "Hình", widget: "image" }, width, alt] },
            { name: "video", label: "Video", widget: "object", summary: "Video · {{width}}", fields: [{ name: "file", label: "Video (mp4 hoặc mov, dưới 40 MB)", widget: "file", accept: "video/mp4,video/quicktime,video/webm" }, width, alt] },
          ],
        },
      ],
    },
    {
      name: "pages", label: "Các trang", icon: "web",
      files: [
        {
          name: "home", label: "Home", icon: "home", file: "content/home.json", format: "json", preview_path: "/",
          fields: [
            area("hero", "Câu giới thiệu lớn", { hint: "4 cụm nằm giữa **hai dấu sao** sẽ sáng lên khi rê chuột. Giữ đủ 4 cụm và đúng thứ tự." }),
            text("tagline", "Dòng nhỏ dưới hero"),
            group("statement", "Đoạn “I build scalable…”", [
              text("a1", "Dòng 1, trước icon"), text("a2", "Dòng 1, sau icon"), text("b", "Dòng 2"), text("c1", "Dòng 3, trước icon"), text("c2", "Dòng 3, sau icon"),
              text("d", "Dòng 4"), text("e1", "Dòng 5, trước icon"), text("e2", "Dòng 5, sau icon"), text("f", "Dòng 6")], { hint: "Chữ to và chạy theo cuộn chuột, nên giữ độ dài gần như cũ." }),
            text("skillsLabel", "Nhãn trên thẻ kỹ năng"),
            list("skills", "6 thẻ kỹ năng", area("name", "Tên (xuống dòng để tách 2 hàng)"), fixed(6)),
            group("recent", "Recent work", [text("line1", "Dòng 1"), text("line2", "Dòng 2"), area("more", "Chữ “AND MORE”")]),
            group("playground", "Playground", [
              text("title", "Tiêu đề"), text("text", "Câu giới thiệu"), text("shiny", "Phần chữ lấp lánh"), text("note", "Ghi chú nhỏ"),
              group("pos", "Thẻ POS", [area("text", "Mô tả"), list("tags", "3 nhãn", text("tag", "Nhãn"), fixed(3))]),
              group("icon", "Thẻ Icon editor", [area("text", "Mô tả"), list("tags", "3 nhãn", text("tag", "Nhãn"), fixed(3))]),
              area("more", "Thẻ cuối")]),
            seo,
          ],
        },
        {
          name: "about", label: "About", icon: "person", file: "content/about.json", format: "json", preview_path: "about",
          fields: [
            area("intro", "Câu mở đầu"), area("introDetail", "Đoạn giới thiệu"), list("industries", "Các ngành đã làm", text("name", "Tên ngành")), text("cta", "Nút liên hệ"),
            group("contribute", "Where I can contribute", [text("title", "Tiêu đề"), list("cards", "4 thẻ", [text("title", "Tên"), area("text", "Mô tả")], { ...fixed(4), collapsed: true, summary: "{{title}}" })]),
            group("journey", "Kinh nghiệm", [area("title", "Tiêu đề"), list("items", "Công ty", [text("company", "Tên công ty"), text("link", "Website", { required: false }), text("role", "Vị trí"), text("period", "Thời gian"), area("text", "Mô tả")], { collapsed: true, summary: "{{company}} · {{period}}", hint: "Mới nhất ở trên cùng. Tối đa 10." , max: 10 })]),
            group("philosophy", "Design Philosophy", [text("title", "Tiêu đề"), area("text", "Đoạn mở"), list("principles", "5 nguyên tắc", [text("title", "Tên"), area("text", "Mô tả")], { ...fixed(5), collapsed: true, summary: "{{title}}" }), text("cta", "Nút")]),
            group("toolkit", "My Toolkit", [text("title", "Tiêu đề"), area("text", "Mô tả")]),
            list("nav", "5 mục điều hướng bên cạnh", text("name", "Tên"), fixed(5)),
            seo,
          ],
        },
        { name: "work", label: "Work và trang dự án", icon: "grid_view", file: "content/work.json", format: "json", preview_path: "work", fields: [seo,
          group("projectSeo", "SEO của từng trang dự án", [text("title", "Tiêu đề", { hint: "Viết {title} để tự điền tên dự án, ví dụ: {title} | Tai Lam" }), area("description", "Mô tả", { hint: "Viết {description} để lấy phần giới thiệu của dự án" })])] },
        { name: "playground", label: "Playground", icon: "extension", file: "content/playground.json", format: "json", preview_path: "play-ground/play-ground", fields: [text("title", "Tiêu đề"), area("text", "Câu mô tả"), text("button", "Nút"), seo] },
        {
          name: "site", label: "Thông tin chung, CV, liên hệ", icon: "settings", file: "content/site.json", format: "json", preview_path: "/",
          fields: [
            text("brand", "Tên góc trái"),
            group("availability", "Trạng thái nhận việc", [text("line1", "Dòng 1"), text("line2", "Dòng 2")]),
            group("resume", "CV", [text("label", "Chữ trên nút"), { name: "file", label: "File PDF", widget: "file", accept: "application/pdf", media_folder: "/public/uploads/docs", public_folder: "/uploads/docs" }], { collapsed: false }),
            group("contact", "Khung liên hệ", [text("title", "Tiêu đề"), area("text", "Câu mô tả"), text("emailLabel", "Nhãn email"), text("email", "Email"), text("phoneLabel", "Nhãn điện thoại"), text("phone", "Số điện thoại"), text("zaloLabel", "Nhãn Zalo"), text("zalo", "Link Zalo"), text("linkedinLabel", "Nhãn LinkedIn"), text("linkedinText", "Chữ trên link LinkedIn"), text("linkedin", "Link LinkedIn")]),
            group("footer", "Cuối trang Home và About", [text("title", "Câu hỏi"), text("line1", "Dòng 1"), text("line2", "Dòng 2"), { name: "video", label: "Video", widget: "file", accept: "video/mp4,video/quicktime,video/webm", media_folder: "/public/uploads/site", public_folder: "/uploads/site" }]),
            text("loading", "Chữ ở màn hình chờ"),
            text("desktopNotice", "Lời nhắn khi mở trên điện thoại"),
          ],
        },
      ],
    },
  ],
});

export async function cmsConfig(dist) {
  const branch = process.env.VERCEL_GIT_COMMIT_REF || "main"; // a preview edits its own branch
  const dir = path.join(dist, "admin");
  await fs.mkdir(dir, { recursive: true });
  await fs.cp(path.join(process.cwd(), "node_modules/@sveltia/cms/dist"), dir, { recursive: true, filter: (f) => !/\.(map|mjs)$/.test(f) });
  const { load_config_file, ...rest } = config(branch);
  await fs.writeFile(
    path.join(dir, "index.html"),
    `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Tai Lam Portfolio</title>
<script>window.CMS_MANUAL_INIT = true</script>
</head>
<body>
<script src="/admin/sveltia-cms.js"></script>
<script>CMS.init({ config: ${JSON.stringify({ load_config_file, ...rest }).replace(/</g, "\\u003c")} })</script>
</body>
</html>
`,
  );
}
