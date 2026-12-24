"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  LoaderCircle,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  adminService,
  type CreateStoreOrderInput,
  type StoreOrderProduct,
} from "@/services/admin.service";
import { toast } from "@/store/useToastStore";

interface StoreOrderDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

interface StoreCartLine {
  variantId: number;
  productName: string;
  storage: string;
  color: string;
  unitPrice: number;
  available: number;
  quantity: number;
}

function messageFromError(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : "Không thể tạo đơn tại quầy. Vui lòng thử lại.";
}

function money(value: number): string {
  return `${value.toLocaleString("vi-VN")} đ`;
}

export function StoreOrderDialog({
  open,
  onClose,
  onCreated,
}: StoreOrderDialogProps) {
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<StoreOrderProduct[]>([]);
  const [searchedQuery, setSearchedQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [cart, setCart] = useState<StoreCartLine[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [paymentMethod, setPaymentMethod] =
    useState<CreateStoreOrderInput["paymentMethod"]>("CASH");
  const [paymentStatus, setPaymentStatus] =
    useState<CreateStoreOrderInput["paymentStatus"]>("PAID");
  const [discount, setDiscount] = useState("0");
  const [note, setNote] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const normalizedQuery = query.trim();
  useEffect(() => {
    if (!open || normalizedQuery.length < 2) return;

    let active = true;
    const timer = window.setTimeout(async () => {
      setSearchLoading(true);
      setSearchError("");
      try {
        const result =
          await adminService.getStoreOrderProducts(normalizedQuery);
        if (active) {
          setProducts(result.items.filter((product) => product.isActive));
          setSearchedQuery(normalizedQuery);
        }
      } catch (error) {
        if (active) setSearchError(messageFromError(error));
      } finally {
        if (active) setSearchLoading(false);
      }
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [normalizedQuery, open]);

  const subtotal = useMemo(
    () => cart.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0),
    [cart],
  );
  const discountAmount = Number(discount) || 0;
  const total = Math.max(0, subtotal - discountAmount);

  const addVariant = (
    product: StoreOrderProduct,
    variant: StoreOrderProduct["variants"][number],
  ) => {
    const available = Math.max(
      0,
      (variant.inventory?.stock ?? 0) - (variant.inventory?.reserved ?? 0),
    );
    if (available < 1) return;
    setCart((current) => {
      const existing = current.find((line) => line.variantId === variant.id);
      if (existing) {
        if (existing.quantity >= available) return current;
        return current.map((line) =>
          line.variantId === variant.id
            ? { ...line, quantity: line.quantity + 1, available }
            : line,
        );
      }
      return [
        ...current,
        {
          variantId: variant.id,
          productName: product.name,
          storage: variant.storage,
          color: variant.color,
          unitPrice: Number(variant.price),
          available,
          quantity: 1,
        },
      ];
    });
    setSubmitError("");
  };

  const changeQuantity = (variantId: number, delta: number) => {
    setCart((current) =>
      current
        .map((line) =>
          line.variantId === variantId
            ? {
                ...line,
                quantity: Math.min(
                  line.available,
                  Math.max(0, line.quantity + delta),
                ),
              }
            : line,
        )
        .filter((line) => line.quantity > 0),
    );
    setSubmitError("");
  };

  const resetForm = () => {
    setQuery("");
    setProducts([]);
    setSearchedQuery("");
    setCart([]);
    setCustomerName("");
    setCustomerPhone("");
    setCustomerEmail("");
    setPaymentMethod("CASH");
    setPaymentStatus("PAID");
    setDiscount("0");
    setNote("");
    setSubmitError("");
  };

  const handleClose = () => {
    if (submitting) return;
    resetForm();
    onClose();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!customerName.trim()) {
      setSubmitError("Vui lòng nhập tên khách hàng.");
      return;
    }
    if (!/^[0-9+()\s.-]{8,20}$/.test(customerPhone.trim())) {
      setSubmitError("Vui lòng nhập số điện thoại hợp lệ.");
      return;
    }
    if (cart.length === 0) {
      setSubmitError("Vui lòng thêm ít nhất một sản phẩm vào đơn.");
      return;
    }
    if (
      !Number.isInteger(discountAmount) ||
      discountAmount < 0 ||
      discountAmount > subtotal
    ) {
      setSubmitError(
        "Mức giảm giá phải là số nguyên và không vượt quá tạm tính.",
      );
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    try {
      await adminService.createStoreOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim() || undefined,
        paymentMethod,
        paymentStatus,
        discount: discountAmount,
        note: note.trim() || undefined,
        items: cart.map(({ variantId, quantity }) => ({ variantId, quantity })),
      });
      toast.success("Đã tạo đơn bán tại cửa hàng.");
      onCreated();
      resetForm();
      onClose();
    } catch (error) {
      const message = messageFromError(error);
      setSubmitError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && handleClose()}>
      <DialogHeader className="pr-8">
        <DialogTitle className="text-xl">Tạo đơn bán tại cửa hàng</DialogTitle>
        <DialogDescription>
          Đơn được ghi nhận là bán tại quầy, không tính phí giao hàng. Tồn kho
          được cập nhật ngay sau khi tạo.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-5">
        <section className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-slate-700">Tên khách hàng *</span>
            <Input
              maxLength={120}
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              autoComplete="name"
            />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-slate-700">Số điện thoại *</span>
            <Input
              type="tel"
              maxLength={20}
              value={customerPhone}
              onChange={(event) => setCustomerPhone(event.target.value)}
              autoComplete="tel"
            />
          </label>
          <label className="space-y-1.5 text-sm sm:col-span-2">
            <span className="font-medium text-slate-700">Email (tùy chọn)</span>
            <Input
              type="email"
              maxLength={254}
              value={customerEmail}
              onChange={(event) => setCustomerEmail(event.target.value)}
              autoComplete="email"
            />
          </label>
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-bold text-slate-800">Sản phẩm</h3>
          <label className="relative block">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm tên điện thoại..."
              className="pl-9"
            />
          </label>
          {searchLoading && (
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <LoaderCircle size={15} className="animate-spin" /> Đang tìm sản
              phẩm...
            </p>
          )}
          {searchError && (
            <p role="alert" className="text-sm text-rose-600">
              {searchError}
            </p>
          )}
          {!searchLoading &&
            !searchError &&
            normalizedQuery.length >= 2 &&
            searchedQuery === normalizedQuery && (
              <div className="max-h-44 space-y-2 overflow-y-auto rounded-lg border border-slate-200 p-2">
                {products.length === 0 ? (
                  <p className="p-2 text-sm text-slate-500">
                    Không tìm thấy sản phẩm đang kinh doanh.
                  </p>
                ) : (
                  products.map((product) => (
                    <div
                      key={product.id}
                      className="rounded-md bg-slate-50 p-2"
                    >
                      <p className="mb-1 text-sm font-semibold text-slate-800">
                        {product.name}
                      </p>
                      <div className="space-y-1">
                        {product.variants.map((variant) => {
                          const available = Math.max(
                            0,
                            (variant.inventory?.stock ?? 0) -
                              (variant.inventory?.reserved ?? 0),
                          );
                          return (
                            <div
                              key={variant.id}
                              className="flex items-center justify-between gap-2 text-xs"
                            >
                              <span className="min-w-0 text-slate-600">
                                {variant.storage} · {variant.color} ·{" "}
                                {money(Number(variant.price))} · Còn {available}
                              </span>
                              <button
                                type="button"
                                disabled={available < 1}
                                onClick={() => addVariant(product, variant)}
                                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-blue-200 bg-white px-2 py-1 font-semibold text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <Plus size={13} /> Thêm
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
        </section>

        <section className="space-y-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <ShoppingBag size={16} /> Giỏ hàng ({cart.length})
          </h3>
          {cart.length === 0 ? (
            <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">
              Chưa có sản phẩm nào được chọn.
            </p>
          ) : (
            <div className="max-h-36 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 px-3">
              {cart.map((line) => (
                <div
                  key={line.variantId}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {line.productName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {line.storage} · {line.color} · {money(line.unitPrice)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label="Giảm số lượng"
                      onClick={() => changeQuantity(line.variantId, -1)}
                      className="rounded border border-slate-200 p-1"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="w-7 text-center text-sm font-semibold">
                      {line.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Tăng số lượng"
                      disabled={line.quantity >= line.available}
                      onClick={() => changeQuantity(line.variantId, 1)}
                      className="rounded border border-slate-200 p-1 disabled:opacity-40"
                    >
                      <Plus size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label="Xóa sản phẩm"
                      onClick={() =>
                        setCart((current) =>
                          current.filter(
                            (item) => item.variantId !== line.variantId,
                          ),
                        )
                      }
                      className="ml-1 rounded p-1 text-rose-600"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-slate-700">Thanh toán bằng</span>
            <select
              value={paymentMethod}
              onChange={(event) =>
                setPaymentMethod(
                  event.target.value as CreateStoreOrderInput["paymentMethod"],
                )
              }
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="CASH">Tiền mặt</option>
              <option value="CARD">Thẻ ngân hàng</option>
              <option value="BANK_TRANSFER">Chuyển khoản / QR</option>
            </select>
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-slate-700">Thanh toán</span>
            <select
              value={paymentStatus}
              onChange={(event) =>
                setPaymentStatus(
                  event.target.value as CreateStoreOrderInput["paymentStatus"],
                )
              }
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="PAID">Đã nhận đủ tiền</option>
              <option value="PENDING">Chưa thanh toán</option>
            </select>
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-slate-700">Giảm giá (đ)</span>
            <Input
              type="number"
              min="0"
              step="1"
              value={discount}
              onChange={(event) => setDiscount(event.target.value)}
            />
          </label>
          <label className="space-y-1.5 text-sm sm:col-span-2">
            <span className="font-medium text-slate-700">Ghi chú</span>
            <textarea
              rows={2}
              maxLength={1000}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </label>
        </section>

        <section className="space-y-1 rounded-lg bg-slate-50 p-3 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Tạm tính</span>
            <span>{money(subtotal)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Giảm giá</span>
            <span>-{money(discountAmount)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Phí giao hàng</span>
            <span>0 đ (mua tại quầy)</span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-900">
            <span>Tổng cộng</span>
            <span>{money(total)}</span>
          </div>
        </section>

        {paymentMethod === "BANK_TRANSFER" && paymentStatus === "PAID" && (
          <p className="text-xs text-amber-700">
            Chỉ chọn “Đã nhận đủ tiền” sau khi nhân viên xác nhận giao dịch đã
            vào tài khoản.
          </p>
        )}

        {submitError && (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-700"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            {submitError}
          </p>
        )}

        <DialogFooter className="flex-col sm:flex-row">
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 sm:w-auto"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 sm:w-auto"
          >
            {submitting && <LoaderCircle size={16} className="animate-spin" />}
            {submitting ? "Đang tạo đơn..." : "Tạo đơn tại quầy"}
          </button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
