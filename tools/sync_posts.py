#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""BackToTheFuture OS 2026 — 博客文章同步脚本（零依赖，仅使用 Python 3 标准库）

用法（在项目任意位置运行均可）：

    python tools/sync_posts.py

它会：
  1. 扫描 posts/*.md 顶部的 --- frontmatter
     （title / date / category / tags / summary / pinned）
  2. 校验字段并按日期倒序排序（同日期按 slug 升序）
  3. 重新生成 posts/index.json 与项目根目录的 rss.xml（标准 RSS 2.0）
  4. 站点名称 / 网址 / 描述从 data/profile.js 的 site 区块读取（只需改 profile.js）

新增文章流程：在 posts/ 新建 <slug>.md（文件名即文章直达链接里的 slug），
然后运行 `python tools/sync_posts.py` 即可。
"""
from __future__ import annotations

import json
import re
import sys
from datetime import datetime, timedelta, timezone
from email.utils import format_datetime
from html import escape as xml_escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
POSTS_DIR = ROOT / "posts"
INDEX_PATH = POSTS_DIR / "index.json"
RSS_PATH = ROOT / "rss.xml"
PROFILE_PATH = ROOT / "data" / "profile.js"

CATEGORIES = ["作品展示", "技术折腾", "思考随笔"]
REQUIRED_FIELDS = ["title", "date", "category", "tags", "summary", "pinned"]
SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9_-]*$")
TZ_CN = timezone(timedelta(hours=8))

DEFAULT_SITE = {
    "title": "我的日志 · BackToTheFuture OS 2026",
    "url": "https://kasyou.github.io/backtothefuture/",
    "description": "一台 2003 年未来概念机里的个人博客：技术折腾与思考随笔。",
    "author": "Kasyou",
    "language": "zh-CN",
}


class PostError(Exception):
    pass


# ------------------------------------------------------------------
# 站点信息：从 data/profile.js 的 site 区块读取（与 JSON 兼容的写法）
# ------------------------------------------------------------------

def load_site_info() -> dict:
    info = dict(DEFAULT_SITE)
    try:
        text = PROFILE_PATH.read_text(encoding="utf-8")
    except OSError:
        return info
    match = re.search(r"site\s*:\s*\{([^}]*)\}", text, re.S)
    if not match:
        return info
    block = match.group(1)
    data = None
    for candidate in (block, re.sub(r"//[^\n]*", "", block)):
        cleaned = re.sub(r",\s*([}\]])", r"\1", candidate)
        try:
            data = json.loads("{" + cleaned + "}")
            break
        except (ValueError, TypeError):
            data = None
    if not isinstance(data, dict):
        return info
    for key in info:
        value = data.get(key)
        if isinstance(value, str) and value.strip():
            info[key] = value.strip()
    if not info["url"].endswith("/"):
        info["url"] += "/"
    return info


# ------------------------------------------------------------------
# Frontmatter 解析（YAML 的一个小心子集）
# ------------------------------------------------------------------

def parse_value(raw: str):
    raw = raw.strip()
    if raw == "":
        return ""
    if raw.startswith("[") and raw.endswith("]"):
        inner = raw[1:-1].strip()
        if not inner:
            return []
        try:
            data = json.loads(raw)
            if isinstance(data, list):
                return [str(item).strip() for item in data if str(item).strip()]
        except ValueError:
            pass
        items = []
        for part in inner.split(","):
            part = part.strip()
            if len(part) >= 2 and part[0] == part[-1] and part[0] in "\"'":
                part = part[1:-1]
            if part:
                items.append(part)
        return items
    if raw.lower() in ("true", "false"):
        return raw.lower() == "true"
    if len(raw) >= 2 and raw[0] == raw[-1] and raw[0] in "\"'":
        if raw[0] == '"':
            try:
                return json.loads(raw)
            except ValueError:
                return raw[1:-1]
        return raw[1:-1].replace("\\'", "'")
    return raw


def parse_frontmatter(text: str, source: str):
    normalized = text.replace("\r\n", "\n").replace("\r", "\n")
    lines = normalized.split("\n")
    if not lines or lines[0].strip() != "---":
        raise PostError(f"{source}: 文件必须以 --- 开头的 frontmatter 起始")
    end = None
    for idx in range(1, len(lines)):
        if lines[idx].strip() in ("---", "..."):
            end = idx
            break
    if end is None:
        raise PostError(f"{source}: frontmatter 缺少结束的 ---")
    meta = {}
    for offset in range(1, end):
        line = lines[offset].strip()
        if not line or line.startswith("#"):
            continue
        match = re.match(r"^([A-Za-z_][\w-]*)\s*:\s*(.*)$", line)
        if not match:
            raise PostError(f"{source}: frontmatter 第 {offset + 1} 行无法解析：{line}")
        meta[match.group(1)] = parse_value(match.group(2))
    body = "\n".join(lines[end + 1:]).strip()
    return meta, body


# ------------------------------------------------------------------
# 字数与阅读时长
# ------------------------------------------------------------------

def count_words(markdown_text: str) -> int:
    text = re.sub(r"```[\s\S]*?```", " ", markdown_text)
    text = re.sub(r"!\[[^\]]*\]\([^)]*\)", " ", text)
    text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"[#>*_`~|\[\]()\-]", " ", text)
    cjk = len(re.findall(r"[\u3400-\u9fff]", text))
    latin = len(re.findall(r"[A-Za-z0-9]+", text))
    return cjk + latin


# ------------------------------------------------------------------
# 读取并校验单篇文章
# ------------------------------------------------------------------

def load_post(path: Path) -> dict:
    slug = path.stem
    source = f"posts/{path.name}"
    if not SLUG_RE.match(slug):
        raise PostError(f"{source}: 文件名（slug）只能包含小写字母、数字、- 与 _，且以字母或数字开头")
    try:
        raw = path.read_text(encoding="utf-8")
    except OSError as exc:
        raise PostError(f"{source}: 读取失败：{exc}") from exc
    meta, body = parse_frontmatter(raw, source)

    missing = [field for field in REQUIRED_FIELDS if field not in meta]
    if missing:
        raise PostError(f"{source}: frontmatter 缺少字段：{', '.join(missing)}")

    title = meta["title"]
    summary = meta["summary"]
    if not isinstance(title, str) or not title.strip():
        raise PostError(f"{source}: title 不能为空")
    if not isinstance(summary, str) or not summary.strip():
        raise PostError(f"{source}: summary 不能为空")

    date_str = str(meta["date"]).strip()
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", date_str):
        raise PostError(f"{source}: date 必须是 YYYY-MM-DD 格式，当前为 {date_str!r}")
    try:
        datetime.strptime(date_str, "%Y-%m-%d")
    except ValueError as exc:
        raise PostError(f"{source}: date 不是有效日期：{date_str}") from exc

    category = str(meta["category"]).strip()
    if category not in CATEGORIES:
        raise PostError(f"{source}: category 必须是预设分类之一（{' / '.join(CATEGORIES)}），当前为 {category!r}")

    tags = meta["tags"]
    if not isinstance(tags, list) or not tags:
        raise PostError(f"{source}: tags 必须是非空数组，例如 tags: [\"随笔\", \"未来\"]")
    tags = [str(tag).strip() for tag in tags if str(tag).strip()]

    pinned = meta["pinned"]
    if not isinstance(pinned, bool):
        raise PostError(f"{source}: pinned 必须是 true 或 false")

    word_count = count_words(body)
    reading_time = max(1, round(word_count / 350))

    return {
        "slug": slug,
        "title": title.strip(),
        "date": date_str,
        "category": category,
        "tags": tags,
        "summary": summary.strip(),
        "pinned": pinned,
        "readingTime": reading_time,
        "wordCount": word_count,
        "file": f"posts/{path.name}",
    }


# ------------------------------------------------------------------
# 输出 RSS 2.0
# ------------------------------------------------------------------

def rfc822(date_str: str, hour: int = 8) -> str:
    moment = datetime.strptime(date_str, "%Y-%m-%d").replace(hour=hour, minute=0, second=0, tzinfo=TZ_CN)
    return format_datetime(moment)


def build_rss(posts: list, site: dict) -> str:
    site_url = site["url"]
    last_build = rfc822(posts[0]["date"]) if posts else rfc822(datetime.now(TZ_CN).strftime("%Y-%m-%d"), 0)
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
        "  <channel>",
        f"    <title>{xml_escape(site['title'])}</title>",
        f"    <link>{xml_escape(site_url)}</link>",
        f"    <description>{xml_escape(site['description'])}</description>",
        f"    <language>{xml_escape(site['language'])}</language>",
        f"    <lastBuildDate>{xml_escape(last_build)}</lastBuildDate>",
        f'    <atom:link href="{xml_escape(site_url)}rss.xml" rel="self" type="application/rss+xml"/>',
        "    <generator>BackToTheFuture sync_posts.py</generator>",
    ]
    for post in posts:
        link = f"{site_url}#/post/{post['slug']}"
        lines.extend([
            "    <item>",
            f"      <title>{xml_escape(post['title'])}</title>",
            f"      <link>{xml_escape(link)}</link>",
            f'      <guid isPermaLink="false">{xml_escape(link)}</guid>',
            f"      <pubDate>{xml_escape(rfc822(post['date']))}</pubDate>",
            f"      <category>{xml_escape(post['category'])}</category>",
            f"      <description>{xml_escape(post['summary'])}</description>",
            "    </item>",
        ])
    lines.extend(["  </channel>", "</rss>", ""])
    return "\n".join(lines)


# ------------------------------------------------------------------
# 主流程
# ------------------------------------------------------------------

def main() -> int:
    site = load_site_info()
    files = sorted(path for path in POSTS_DIR.glob("*.md") if path.is_file())
    posts = []
    errors = []
    for path in files:
        try:
            posts.append(load_post(path))
        except PostError as exc:
            errors.append(str(exc))
    if errors:
        print("[sync_posts] 同步失败，未写入任何文件：", file=sys.stderr)
        for message in errors:
            print("  - " + message, file=sys.stderr)
        return 1

    posts.sort(key=lambda item: item["slug"])
    posts.sort(key=lambda item: item["date"], reverse=True)

    index = {
        "generatedBy": "tools/sync_posts.py",
        "site": site["title"],
        "categories": CATEGORIES,
        "updated": posts[0]["date"] if posts else "",
        "posts": posts,
    }
    INDEX_PATH.write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    RSS_PATH.write_text(build_rss(posts, site), encoding="utf-8")

    print(f"[sync_posts] 已同步 {len(posts)} 篇文章 → posts/index.json, rss.xml")
    for post in posts:
        flag = " [置顶]" if post["pinned"] else ""
        print(f"  {post['date']}  {post['category']}{flag}  {post['title']}  ({post['wordCount']} 字, {post['readingTime']} 分钟)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
