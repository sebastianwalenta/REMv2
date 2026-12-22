#include "UniversalDisplay.hh"

UniversalDisplay :: UniversalDisplay(DisplayTypeEnum display, int sda, int scl, int reset)
{
    bridge=DisplayBridgeFactory::create(display, sda, scl, reset);
}

void UniversalDisplay ::drawBitmap(const Bitmap& bitmap)
{
    bridge->drawBitmap(bitmap);
}

void UniversalDisplay ::write(std::string text)
{
    bridge->write(text);
}

void UniversalDisplay ::clear()
{
    bridge->clear();
}