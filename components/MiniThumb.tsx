import ProductPhoto from "@/components/ProductPhoto";
import ResilientImage from "@/components/ResilientImage";
import type { Product } from "@/lib/catalog";
import { productIllustrationSrc, productPhotos } from "@/lib/media";
import s from "./buyer.module.css";

/** Decorative repeat of the product image, credited with the full-size image elsewhere on the page. */
export default function MiniThumb({ product }: { product: Product }) {
  const photo = productPhotos[product.slug];
  return (
    <span className={s.miniThumb} aria-hidden="true">
      {photo ? (
        <ProductPhoto product={product} photo={photo} />
      ) : (
        <ResilientImage
          src={productIllustrationSrc(product.slug)}
          fallbackSrc={productIllustrationSrc(product.slug)}
          alt=""
          width={40}
          height={40}
          style={{ width: "100%", height: "100%", objectFit: "contain", background: "white" }}
        />
      )}
    </span>
  );
}
