#pragma once
#include <functional>
#include "Bitmap.hh"
#include "DisplayScreen.hh"
#include "../sensors/Sensor.hh"

template <typename T>
class SensorScreen : public DisplayScreen
{
public:
    typedef std::function<const Bitmap*(const T&)> Picker;

    SensorScreen(const std::string& name, Sensor<T>* sensor, Picker picker)
    : DisplayScreen(name), sensor(sensor), picker(picker) {}

    void onEnter(unsigned long) override { redraw = true; }

    void update(UniversalDisplay* display, unsigned long) override
    {
        const Bitmap* picture = sensor->lastValue.empty() ? nullptr : picker(sensor->lastOriginalValue);
        if (!redraw && picture == lastPicture) return;

        if (picture != nullptr) display->drawBitmap(*picture);
        else display->write("No data");
        lastPicture = picture;
        redraw = false;
    }

private:
    Sensor<T>* sensor;
    Picker picker;
    const Bitmap* lastPicture = nullptr;
    bool redraw = true;
};
