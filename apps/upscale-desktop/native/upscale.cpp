// Отдельный процесс для одного прохода. Сеть и декодирование выполняются на CPU.
#define NOMINMAX
#include <windows.h>
#include <wincodec.h>
#include <wrl/client.h>
#include <net.h>
#include <algorithm>
#include <cstdio>
#include <cmath>
#include <string>
#include <vector>

#if NCNN_VULKAN
#error CPU-only ncnn required
#endif

using Microsoft::WRL::ComPtr;
using Bytes = std::vector<unsigned char>;

static void check(HRESULT hr) {
    if (FAILED(hr)) {
        std::fprintf(stderr, "WIC %08lx\n", hr);
        throw 2;
    }
}

static void process(const wchar_t* input, const wchar_t* output,
                    const std::wstring& model, int scale) {
    ComPtr<IWICImagingFactory> factory;
    check(CoCreateInstance(CLSID_WICImagingFactory, nullptr, CLSCTX_INPROC_SERVER,
                           IID_PPV_ARGS(&factory)));
    ComPtr<IWICBitmapDecoder> decoder;
    check(factory->CreateDecoderFromFilename(input, nullptr, GENERIC_READ,
                                            WICDecodeMetadataCacheOnDemand, &decoder));
    ComPtr<IWICBitmapFrameDecode> frame;
    check(decoder->GetFrame(0, &frame));
    UINT w, h;
    check(frame->GetSize(&w, &h));
    // Ограничиваем размер до выделения памяти, с учётом обоих проходов.
    const int factor = scale == 4 ? 8 : 2;
    if (!w || !h || w > 100000u / factor || h > 100000u / factor ||
        uint64_t(w) * h * factor * factor > 536870912ULL) throw 3;
    ComPtr<IWICFormatConverter> rgba;
    check(factory->CreateFormatConverter(&rgba));
    check(rgba->Initialize(frame.Get(), GUID_WICPixelFormat32bppBGRA,
                          WICBitmapDitherTypeNone, nullptr, 0, WICBitmapPaletteTypeCustom));
    Bytes pixels(w * h * 4);
    check(rgba->CopyPixels(nullptr, w * 4, UINT(pixels.size()), pixels.data()));

    ncnn::Net net;
    net.opt.num_threads = 4;
    if (net.load_param((model + L".param").c_str()) ||
        net.load_model((model + L".bin").c_str())) throw 4;

    ComPtr<IWICStream> stream;
    check(factory->CreateStream(&stream));
    check(stream->InitializeFromFilename(output, GENERIC_WRITE));
    ComPtr<IWICBitmapEncoder> png;
    check(factory->CreateEncoder(GUID_ContainerFormatPng, nullptr, &png));
    check(png->Initialize(stream.Get(), WICBitmapEncoderNoCache));
    ComPtr<IWICBitmapFrameEncode> dest;
    check(png->CreateNewFrame(&dest, nullptr));
    check(dest->Initialize(nullptr));
    check(dest->SetSize(w * scale, h * scale));
    auto format = GUID_WICPixelFormat32bppBGRA;
    check(dest->SetPixelFormat(&format));
    if (format != GUID_WICPixelFormat32bppBGRA) throw 5;

    // Пишем PNG полосами. Соседние блоки имеют общий контекст по краям.
    const int tile = 128, pad = 16, stride = w * scale * 4;
    const int width = int(w), height = int(h);
    const float norm[] = {1.f/255, 1.f/255, 1.f/255};
    const float denorm[] = {255,255,255};
    int done = 0;
    const int count = ((width+tile-1)/tile) * ((height+tile-1)/tile);
    for (int y = 0; y < height; y += tile) {
        const int rows = std::min(tile, height-y) * scale;
        Bytes band(size_t(rows) * stride);
        for (int x = 0; x < width; x += tile) {
            const int left = std::max(0, x-pad), top = std::max(0, y-pad);
            const int tw = std::min(width, x+tile+pad)-left;
            const int th = std::min(height, y+tile+pad)-top;
            const int cols = std::min(tile, width-x) * scale;
            auto in = ncnn::Mat::from_pixels(pixels.data() + (top*width+left)*4,
                                              ncnn::Mat::PIXEL_BGRA2RGB, tw, th, width*4);
            if (in.empty()) throw 4;
            in.substract_mean_normalize(nullptr, norm);
            auto ex = net.create_extractor();
            ncnn::Mat out;
            if (ex.input("data", in) || ex.extract("output", out) || out.empty() ||
                out.w != tw*scale || out.h != th*scale || out.c != 3) throw 4;
            out.substract_mean_normalize(nullptr, denorm);
            Bytes rgb(out.w * out.h * 3);
            out.to_pixels(rgb.data(), ncnn::Mat::PIXEL_RGB2BGR);
            auto alpha = [&](int px,int py) {
                return pixels[(std::clamp(py,0,height-1)*width+std::clamp(px,0,width-1))*4+3];
            };
            for (int j=0; j<rows; ++j) {
                auto src = rgb.data()+(((y-top)*scale+j)*out.w+(x-left)*scale)*3;
                auto dst = band.data()+j*stride+x*scale*4;
                for (int i=0; i<cols; ++i) {
                    const float u=x+(i+.5f)/scale-.5f, v=y+(j+.5f)/scale-.5f;
                    const int a=int(std::floor(u)), b=int(std::floor(v));
                    const float f=u-a, g=v-b;
                    for (int c=0;c<3;c++) *dst++=*src++;
                    *dst++=static_cast<unsigned char>(.5f+
                        (1-g)*((1-f)*alpha(a,b)+f*alpha(a+1,b))+
                        g*((1-f)*alpha(a,b+1)+f*alpha(a+1,b+1)));
                }
            }
            std::fprintf(stderr,"%.2f%%\n",100.0 * ++done / count);
        }
        check(dest->WritePixels(rows, stride, UINT(band.size()), band.data()));
    }
    check(dest->Commit());
    check(png->Commit());
}

int wmain(int argc, wchar_t** argv) {
    if (argc != 5 || (wcscmp(argv[4], L"4") && wcscmp(argv[4], L"2"))) return 1;
    if (FAILED(CoInitializeEx(nullptr, COINIT_MULTITHREADED))) return 1;
    int status = 0;
    try { process(argv[1], argv[2], argv[3], _wtoi(argv[4])); }
    catch (int code) { status = code; }
    catch (...) { status = 6; }
    CoUninitialize();
    return status;
}
