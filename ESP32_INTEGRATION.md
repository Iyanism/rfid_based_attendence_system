# ESP32 Integration Guide

This guide explains how to connect your ESP32 RFID scanner to the Next.js Attendance System.

## API Endpoint
- **URL**: `POST https://your-vercel-domain.com/api/attendance/record`
- **Headers**:
  - `Content-Type: application/json`
  - `Authorization: Bearer YOUR_ESP32_API_KEY`

## Example Payload

```json
{
  "rfid_uid": "A1B2C3D4",
  "student_id": "STU001",
  "student_name": "John Doe",
  "device_id": "ROOM101-ESP32"
}
```

## ESP32 C++ Example (Arduino IDE)

Here is a basic snippet demonstrating how to send the POST request after an RFID card is scanned:

```cpp
#include <WiFi.h>
#include <HTTPClient.h>

const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// API Configuration
const char* apiUrl = "https://your-vercel-domain.com/api/attendance/record";
const char* apiKey = "Bearer YOUR_ESP32_API_KEY";
const char* deviceId = "CLASS-ESP32-01";

void setup() {
  Serial.begin(115200);
  WiFi.begin(ssid, password);
  
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("Connected to WiFi!");
}

void loop() {
  // Simulate RFID scan logic here.
  // if (newCardScanned()) {
  //    String uid = getCardUID();
  //    sendAttendanceRecord(uid, "STU123", "Alice Smith");
  // }
  
  delay(1000);
}

void sendAttendanceRecord(String rfid_uid, String student_id, String student_name) {
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(apiUrl);
    
    http.addHeader("Content-Type", "application/json");
    http.addHeader("Authorization", apiKey);
    
    // Construct JSON payload
    String payload = "{\"rfid_uid\":\"" + rfid_uid + "\",";
    payload += "\"student_id\":\"" + student_id + "\",";
    payload += "\"student_name\":\"" + student_name + "\",";
    payload += "\"device_id\":\"" + String(deviceId) + "\"}";
    
    int httpResponseCode = http.POST(payload);
    
    if (httpResponseCode > 0) {
      Serial.print("HTTP Response code: ");
      Serial.println(httpResponseCode);
      String payloadResponse = http.getString();
      Serial.println(payloadResponse);
    } else {
      Serial.print("Error code: ");
      Serial.println(httpResponseCode);
    }
    
    http.end();
  } else {
    Serial.println("WiFi Disconnected");
  }
}
```

## Environment Variables
Ensure you have set the following environment variables in your Vercel deployment:
- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase Project URL
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: Your Supabase Anon Key
- `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase Service Role Key (Required for the API endpoint to bypass RLS)
- `ESP32_API_KEY`: A secure random string used as the Bearer token by your ESP32 devices.
