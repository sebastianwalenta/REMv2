#pragma once
#include <functional>
#include <string>
#include "Bitmap.hh"
#include "../config/env.hh"

struct DisplayToken
{
    typedef std::function<std::string()> TextProvider;

    TextProvider text;
    const Bitmap* bitmap = nullptr;
    unsigned long ttlMs = DISPLAY_TTL_UNLIMITED;
    unsigned long createdAt = 0;
    unsigned long id = 0;

    DisplayToken() {}

    DisplayToken(const std::string& value, unsigned long ttlMs = DISPLAY_TTL_UNLIMITED)
    : text([value]() { return value; }), ttlMs(ttlMs) {}

    DisplayToken(TextProvider provider, unsigned long ttlMs = DISPLAY_TTL_UNLIMITED)
    : text(provider), ttlMs(ttlMs) {}

    DisplayToken(const Bitmap* bitmap, unsigned long ttlMs = DISPLAY_TTL_UNLIMITED)
    : bitmap(bitmap), ttlMs(ttlMs) {}

    std::string readText() const { return text ? text() : std::string(); }
    std::string label() const { return bitmap != nullptr ? std::string(bitmap->name) : readText(); }
    bool isUnlimited() const { return ttlMs == DISPLAY_TTL_UNLIMITED; }
    bool isExpired(unsigned long now) const { return !isUnlimited() && now - createdAt >= ttlMs; }
};
