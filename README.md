# SEITO

seito-official.com 的網站原始檔（Jekyll + GitHub Pages）。

- 文章：`_posts/`
- 活動紀錄：`_events/`
- Creative 專案：`_projects/`
- Merch Archive：`_merch/`
- 上稿後台設定：`.pages.yml`（Pages CMS）
- 舊版 Issue 001 頁面與結帳頁：`issue-001/`、`seito-checkout.html`

## 中英雙語
- 中文是原稿；英文頁在 `/en/`，由 `python3 tools/build_en.py` 產生。`_posts_en`、`_projects_en`、`_events_en`、`_merch_en` 不要手動改。
- 翻譯放在 `_i18n/`：文章在 `posts-*.txt`（T 標題、D 副標、數字對應第幾段），其他頁面在 `pages.txt`。
- 新文章：先寫中文，`python3 tools/build_en.py --show _posts/檔名.md` 列出段落，把翻譯加進 `_i18n/`，再執行 `build_en.py` 和 `mega_thumbs.py`。
- 沒有翻譯的文章，切到 EN 會到英文文章列表。介面文字在 `_data/i18n.yml`。
