#pragma once
#include <cstddef>

template <typename T, size_t Capacity>
class CircularBuffer
{
    static_assert(Capacity > 0, "CircularBuffer needs a capacity of at least 1");

private:
    T items[Capacity];
    size_t head = 0;
    size_t count = 0;
    size_t cursor = 0;

public:
    bool push(const T& item)
    {
        if (full()) return false;
        items[(head + count) % Capacity] = item;
        count++;
        return true;
    }

    void removeAt(size_t index)
    {
        if (index >= count) return;
        for (size_t i = index; i > 0; i--) at(i) = at(i - 1);
        at(0) = T();
        head = (head + 1) % Capacity;
        count--;
        if (index < cursor) cursor--;
        if (cursor >= count) cursor = 0;
    }

    void next()
    {
        if (count > 0) cursor = (cursor + 1) % count;
    }

    void moveTo(size_t index)
    {
        if (index < count) cursor = index;
    }

    T& at(size_t index) { return items[(head + index) % Capacity]; }
    T& current() { return at(cursor); }
    size_t currentIndex() const { return cursor; }
    size_t size() const { return count; }
    bool empty() const { return count == 0; }
    bool full() const { return count == Capacity; }
};
