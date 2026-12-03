package route

import (
	"bytes"
	"fmt"
	"image"
	"image/jpeg"
	_ "image/png"
	"io"
	"net/http"
	"os"
	"strconv"
	"time"

	"golang.org/x/image/draw"
)

// Прототип обслуживает только синтетический fixture. Боевой контракт загрузок шире.
func GET(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	width, widthErr := strconv.Atoi(q.Get("w"))
	height, heightErr := strconv.Atoi(q.Get("h"))
	file := map[string]string{
		"/api/images/large.jpg": "uploads/large.jpg",
		"/api/images/small.jpg": "uploads/small.jpg",
		"/api/images/large.png": "uploads/large.png",
	}[q.Get("url")]
	if file == "" || widthErr != nil || heightErr != nil || width < 1 || height < 1 || width > 2000 || height > 2000 {
		http.Error(w, "Invalid benchmark request", http.StatusBadRequest)
		return
	}
	start := time.Now()
	source, err := os.Open(file)
	if err != nil {
		http.Error(w, "Fixture missing", http.StatusInternalServerError)
		return
	}
	defer source.Close()
	output, err := render(source, width, height)
	if err != nil {
		http.Error(w, "Fixture processing failed", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "image/jpeg")
	w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
	w.Header().Set("Server-Timing", fmt.Sprintf("image;dur=%.3f", float64(time.Since(start))/float64(time.Millisecond)))
	_, _ = w.Write(output)
}

func render(source io.Reader, width, height int) ([]byte, error) {
	img, _, err := image.Decode(source)
	if err != nil {
		return nil, err
	}

	bounds := img.Bounds()
	cropWidth, cropHeight := bounds.Dx(), bounds.Dy()
	if cropWidth*height > cropHeight*width {
		cropWidth = cropHeight * width / height
	} else {
		cropHeight = cropWidth * height / width
	}
	offset := bounds.Min.Add(image.Pt((bounds.Dx()-cropWidth)/2, (bounds.Dy()-cropHeight)/2))
	crop := image.Rectangle{Min: offset, Max: offset.Add(image.Pt(cropWidth, cropHeight))}
	resized := image.NewRGBA(image.Rect(0, 0, width, height))
	draw.CatmullRom.Scale(resized, resized.Bounds(), img, crop, draw.Src, nil)
	var output bytes.Buffer
	if err := jpeg.Encode(&output, resized, &jpeg.Options{Quality: 75}); err != nil {
		return nil, err
	}
	return output.Bytes(), nil
}
