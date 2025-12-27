# scraper-python.py
# To run this script, paste `python scraper-python.py` in the terminal

import requests
from bs4 import BeautifulSoup
import json
import re
from datetime import datetime, time

BASE_URL = "https://ticket.fany.lol/search/event_more"

def scrape(name):
    session = requests.Session()
    session.headers.update({
        "User-Agent": "Mozilla/5.0",
        "Accept-Language": "ja,en;q=0.9",
    })

    offset = 0
    step = 10
    results = []

    while True:
        params = {
            "keywords": name,
            "search_type": "search_string",
            "offset": offset,
        }

        r = session.get(BASE_URL, params=params, timeout=20)
        r.raise_for_status()

        payload = r.json()
        performances = payload.get("performances", [])
        load_count = payload.get("load_count", 0)

        if not performances:
            break

        for p in performances:
            fcfs_sale = get_general_sale_start(p, "一般発売")
            reserve_sale = get_general_sale_start(p, "FANY IDメンバー抽選先行")

            fcfs_dt = fcfs_sale["normalized_dt"] if fcfs_sale else None
            reserve_dt = reserve_sale["normalized_dt"] if reserve_sale else None

            fcfs_url = fcfs_sale["url"] if fcfs_sale else None
            reserve_url = reserve_sale["url"] if reserve_sale else None

            fcfs_status = fcfs_sale["status"] if fcfs_sale else None
            reserve_status = reserve_sale["status"] if reserve_sale else None

            prefecture = fcfs_sale["prefecture"] if fcfs_sale else None

            results.append({
                "id": p.get("id"),
                "event_id": p.get("event_id"),
                "name": p.get("name"),
                "date": clean_date(p.get("performance_date")),
                "start_time": start_time(p.get("start_time")),
                "venue": p.get("venue_name"),
                "fcfs_sales_start_datetime": fcfs_dt.isoformat() if fcfs_dt else None,
                "fcfs_sales_url": fcfs_url,
                "fcfs_sales_status": fcfs_status,
                "reserve_sales_start_datetime": reserve_dt.isoformat() if reserve_dt else None,
                "reserve_sales_url": reserve_url,
                "reserve_sales_status": reserve_status,
                "prefecture_id": prefecture,

            })

        if load_count < step:
            break

        offset += step

    return results

"""helper function for getting sale start date and time based on the type of the sale"""
def get_general_sale_start(performance, type):
    sales = performance.get("performance_sales", [])

    for sale in sales:
        if sale.get("sales_name") == type:
            return {"dt": sale.get("sales_start_datetime"),
                    "normalized_dt":normalize_dt(sale.get("sales_start_datetime")),
                    "url": sale.get("destination_url"),
                    "status": sale.get("display_sales_status"),
                    "prefecture": sale.get("prefecture_code"),
                    }

    return None

"""helper for nomalize the date"""
def normalize_dt(s: str | None) -> datetime | None:
    if not s:
        return None

    # 1) remove HTML tags like <span ...>月</span>
    s = re.sub(r"<[^>]*>", "", s)

    # Now it looks like: 2025/11/17(月) 10:00  (or possibly truncated)
    s = s.strip()

    # 2) remove "(月)" or any "(...)" day-of-week part
    s = re.sub(r"\([^)]*\)", "", s).strip()

    # 3) parse
    # Expect: YYYY/MM/DD HH:MM
    try:
        return datetime.strptime(s, "%Y/%m/%d %H:%M")
    except ValueError:
        return None

"""cleaning up show date"""
def clean_date(s: str | None) -> str | None:
    if not s:
        return None
    # remove span tags only
    s = re.sub(r"<[^>]*>", "", s)
    return s.strip()

def start_time(s: str | None) -> str | None:
    if not s:
        return None
    try:
        hours = int(s[0:2])
        minutes = int(s[2:4])

        return f"{hours:02d}:{minutes:02d}"

    except ValueError:
        return None


if __name__ == '__main__':
    print(scrape('やさしいズ')[:10])
