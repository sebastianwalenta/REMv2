#pragma once
#include <U8g2lib.h>
#include "DisplayBridge.hh"
#include <Arduino.h>
#include <string>

class AdafruitSSD1306_64x32 : public DisplayBridge
{
public:
    U8G2_SSD1306_64X32_1F_F_HW_I2C u8g2;
    AdafruitSSD1306_64x32(int width, int height, int sda, int scl, int reset = U8X8_PIN_NONE);

    void clear() override;
    void write(std::string text) override;
    void drawBitmap(const Bitmap& bitmap) override;
};