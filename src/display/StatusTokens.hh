#pragma once
#include <WiFi.h>
#include "DisplayToken.hh"
#include "../config/env.hh"

inline DisplayToken ipToken()
{
    return DisplayToken([]() -> std::string {
        if (WiFi.status() != WL_CONNECTED) return "No WiFi";
        return WiFi.localIP().toString().c_str();
    });
}

inline DisplayToken hostToken()
{
    return DisplayToken(HOSTNAME ".local");
}

inline DisplayToken signalToken()
{
    return DisplayToken([]() -> std::string {
        if (WiFi.status() != WL_CONNECTED) return "";
        return std::to_string(WiFi.RSSI()) + " dBm";
    });
}
