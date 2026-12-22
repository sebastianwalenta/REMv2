#pragma once
#include <math.h>
#include "boatBitmap.hh"
#include "../Bitmap.hh"
#include "../../common/DataStruct/GyroAcceleratorDataStruct.hh"

static const Bitmap BOAT_UPRIGHT = {"Loď", boat, 72, 20};
static const Bitmap BOAT_RIGHT_45 = {"Loď 45° vpravo", boat_45, 72, 20};
static const Bitmap BOAT_RIGHT_90 = {"Loď 90° vpravo", boat_90, 72, 20};
static const Bitmap BOAT_LEFT_45 = {"Loď 45° vlevo", boat_225, 72, 20};
static const Bitmap BOAT_LEFT_90 = {"Loď 90° vlevo", boat_270, 72, 20};

static const Bitmap* const DISPLAY_IMAGES[] = {&BOAT_UPRIGHT, &BOAT_RIGHT_45, &BOAT_RIGHT_90, &BOAT_LEFT_45, &BOAT_LEFT_90};

inline const Bitmap* pickBoatByTilt(const GyroAcceleratorDataStruct& data)
{
    float ax = data.ax, ay = data.ay, az = data.az;
    float angle = atan2f(ay, sqrtf(ax * ax + az * az)) * 57.29578f;

    if (angle >= 67.5f) return &BOAT_RIGHT_90;
    if (angle >= 22.5f) return &BOAT_RIGHT_45;
    if (angle <= -67.5f) return &BOAT_LEFT_90;
    if (angle <= -22.5f) return &BOAT_LEFT_45;
    return &BOAT_UPRIGHT;
}
