import React, { useState, useRef, useEffect } from "react";
import { createWorker } from "tesseract.js";
import Papa from "papaparse";
import SummaryView from "./SummaryView.jsx";

const ScannerApp = () => {
  const [scannedItems, setScannedItems] = useState([
    {
      id: 1,
      type: "Ribeye Steak",
      weight: 1.25,
      timestamp: new Date().toISOString(),
    },
    {
      id: 2,
      type: "Ground Beef",
      weight: 1.0,
      timestamp: new Date().toISOString(),
    },
    {
      id: 3,
      type: "Pork Chop",
      weight: 0.75,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [isScanning, setIsScanning] = useState(false);
  const [cameraStream, setCameraStream] = useState(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // Predefined meat types for recognition
  const meatTypes = [
    "Ribeye",
    "Sirloin",
    "Chuck",
    "Ground Beef",
    "Brisket",
    "Pork Chop",
    "T-Bone",
    "Filet Mignon",
    "Strip Steak",
    "Tenderloin",
    "Round",
    "Flank",
    "Skirt",
    "Short Rib",
    "Prime Rib",
    "Bacon",
    "Ham",
    "Sausage",
    "Chicken",
    "Turkey",
    "Lamb",
  ];

  // Initialize camera on component mount
  useEffect(() => {
    const initCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" }, // Use back camera on mobile
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        });
        setCameraStream(stream);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error("Error accessing camera:", error);
      }
    };

    initCamera();

    // Cleanup function
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Update video source when stream changes
  useEffect(() => {
    if (videoRef.current && cameraStream) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [cameraStream]);

  // Parser function to extract meat type and weight from OCR text
  const parseOCRText = (text) => {
    const upperText = text.toUpperCase();

    // Find meat type
    let foundMeatType = null;
    for (const meatType of meatTypes) {
      if (upperText.includes(meatType.toUpperCase())) {
        foundMeatType = meatType;
        break;
      }
    }

    // Find weight - look for patterns like "1.25 lb", "20 oz", "2.5 lbs"
    const weightRegex = /(\d+\.?\d*)\s*(lb|lbs|oz)/gi;
    const weightMatch = weightRegex.exec(text);

    let weightInPounds = null;
    if (weightMatch) {
      const value = parseFloat(weightMatch[1]);
      const unit = weightMatch[2].toLowerCase();

      if (unit === "oz") {
        weightInPounds = value / 16; // Convert ounces to pounds
      } else {
        weightInPounds = value;
      }
    }

    return {
      type: foundMeatType,
      weight: weightInPounds,
    };
  };

  // Scan item function using OCR
  const handleScanItem = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    setIsScanning(true);

    try {
      // Capture frame from video
      const canvas = canvasRef.current;
      const video = videoRef.current;
      const context = canvas.getContext("2d");

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Get image data for OCR
      const imageData = canvas.toDataURL("image/png");

      // Initialize Tesseract worker
      const worker = await createWorker("eng");

      // Perform OCR
      const {
        data: { text },
      } = await worker.recognize(imageData);

      // Parse the recognized text
      const parsed = parseOCRText(text);

      if (parsed.type && parsed.weight) {
        // Create new scanned item
        const newItem = {
          id: Date.now(),
          type: parsed.type,
          weight: Math.round(parsed.weight * 100) / 100, // Round to 2 decimal places
          timestamp: new Date().toISOString(),
        };

        setScannedItems((prev) => [...prev, newItem]);
      } else {
        alert(
          "Could not detect meat type or weight. Please ensure the label is clearly visible."
        );
      }

      // Cleanup worker
      await worker.terminate();
    } catch (error) {
      console.error("Error during OCR scanning:", error);
      alert("Error occurred during scanning. Please try again.");
    } finally {
      setIsScanning(false);
    }
  };

  // Export CSV function
  const handleExport = () => {
    // Prepare individual scans data
    const individualScansData = scannedItems.map((item) => ({
      ID: item.id,
      Type: item.type,
      "Weight (lbs)": item.weight,
      Timestamp: new Date(item.timestamp).toLocaleString(),
    }));

    // Prepare aggregated summary data
    const aggregated = scannedItems.reduce((acc, item) => {
      acc[item.type] = (acc[item.type] || 0) + item.weight;
      return acc;
    }, {});

    const summaryData = Object.entries(aggregated).map(([type, weight]) => ({
      "Meat Type": type,
      "Total Weight (lbs)": Math.round(weight * 100) / 100,
    }));

    // Convert to CSV
    const individualCSV = Papa.unparse(individualScansData);
    const summaryCSV = Papa.unparse(summaryData);

    // Combine CSVs
    const combinedCSV = `--- INDIVIDUAL SCANS ---\n${individualCSV}\n\n--- AGGREGATED SUMMARY ---\n${summaryCSV}`;

    // Create mailto link
    const subject = encodeURIComponent(
      `Meat Inventory Export - ${new Date().toLocaleDateString()}`
    );
    const body = encodeURIComponent(combinedCSV);
    const mailtoLink = `mailto:youremail@example.com?subject=${subject}&body=${body}`;

    // Open email client
    window.location.href = mailtoLink;
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-gray-800 p-4 shadow-lg">
        <h1 className="text-2xl font-bold text-center">
          Meat Inventory Scanner
        </h1>
      </header>

      {/* Main Content */}
      <div className="flex flex-col p-4 space-y-6">
        {/* Camera Section */}
        <div className="flex-1">
          <div
            className="relative bg-gray-700 rounded-lg overflow-hidden"
            style={{ minHeight: "300px" }}
          >
            {cameraStream ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
                style={{ minHeight: "300px" }}
              />
            ) : (
              <div className="flex items-center justify-center h-full min-h-[300px] text-gray-400">
                <p>Initializing Camera...</p>
              </div>
            )}

            {/* Loading overlay */}
            {isScanning && (
              <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
                  <p className="text-white">Scanning label...</p>
                </div>
              </div>
            )}
          </div>

          {/* Hidden canvas for image capture */}
          <canvas ref={canvasRef} style={{ display: "none" }} />
        </div>

        {/* Buttons Section */}
        <div className="flex space-x-4 justify-center">
          <button
            onClick={handleScanItem}
            disabled={isScanning || !cameraStream}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 px-8 py-3 rounded-lg font-semibold text-lg transition-colors"
          >
            {isScanning ? "Scanning..." : "Scan Item"}
          </button>
          <button
            onClick={handleExport}
            className="bg-green-600 hover:bg-green-700 px-8 py-3 rounded-lg font-semibold text-lg transition-colors"
          >
            Export CSV
          </button>
        </div>

        {/* Scanned Items Section */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Scanned Items</h2>
          <div className="bg-gray-800 rounded-lg p-4 max-h-60 overflow-y-auto">
            {scannedItems.length === 0 ? (
              <p className="text-gray-400 text-center">No items scanned yet</p>
            ) : (
              <div className="space-y-2">
                {scannedItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between items-center p-3 bg-gray-700 rounded"
                  >
                    <span className="font-medium">{item.type}</span>
                    <span className="text-gray-300">{item.weight} lbs</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Summary View */}
        <SummaryView scannedItems={scannedItems} />
      </div>
    </div>
  );
};

export default ScannerApp;
