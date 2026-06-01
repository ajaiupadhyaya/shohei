from __future__ import annotations


def inject_theme() -> str:
    return """
    <style>
    .stApp {
        background-color: #0b1020;
        color: #dbe4f3;
    }
    .metric-card {
        background-color: #131a2b;
        border-radius: 14px;
        padding: 12px 16px;
        border: 1px solid #1f2a44;
    }
    h1, h2, h3 {
        color: #e8efff;
    }
    .caption {
        color: #8aa0c6;
        font-size: 0.85rem;
    }
    </style>
    """
