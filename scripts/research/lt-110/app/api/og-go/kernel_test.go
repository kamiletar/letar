package route

import (
	"bytes"
	"os"
	"testing"
)

func BenchmarkJPEG(b *testing.B) {
	input, err := os.ReadFile("../../../uploads/large.jpg")
	if err != nil {
		b.Fatal(err)
	}
	b.ReportAllocs()
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		output, err := render(bytes.NewReader(input), 1200, 630)
		if err != nil || len(output) == 0 {
			b.Fatalf("JPEG не получен: %v", err)
		}
	}
}
