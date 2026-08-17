const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = 3000;

// =====================================================
// SETTINGS
// =====================================================

const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "123456";

// =====================================================
// PATHS
// =====================================================

const DATA_DIR = path.join(__dirname, "data");

const PRODUCTS_FILE = path.join(
    DATA_DIR,
    "products.json"
);

const ORDERS_FILE = path.join(
    DATA_DIR,
    "orders.json"
);

// اسم صفحة المتجر عندك
const STORE_FILE = "EL-Aglan.html";

const ADMIN_FILE = "admin.html";

// =====================================================
// MIDDLEWARE
// =====================================================

app.use(cors());

app.use(
    express.json({
        limit: "5mb"
    })
);

app.use(
    express.urlencoded({
        extended: true
    })
);

// =====================================================
// DATA FOLDER
// =====================================================

if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {
        recursive: true
    });
}

// =====================================================
// DEFAULT PRODUCTS
// =====================================================

const defaultProducts = [
    {
        id: 1,
        name: "عجوة",
        weight: "1 كيلو",
        price: 100,
        badge: "الأكثر طلبًا",
        image: "",
        stock: 50,
        active: true
    },

    {
        id: 2,
        name: "بلح سكوتي",
        weight: "1 كيلو",
        price: 80,
        badge: "جديد",
        image: "",
        stock: 50,
        active: true
    },

    {
        id: 3,
        name: "بلح صعيدي",
        weight: "1 كيلو",
        price: 90,
        badge: "",
        image: "",
        stock: 50,
        active: true
    },

    {
        id: 4,
        name: "مجدول",
        weight: "1 كيلو",
        price: 150,
        badge: "مميز",
        image: "",
        stock: 50,
        active: true
    },

    {
        id: 5,
        name: "برحي",
        weight: "1 كيلو",
        price: 120,
        badge: "جديد",
        image: "",
        stock: 50,
        active: true
    },

    {
        id: 6,
        name: "سكري",
        weight: "1 كيلو",
        price: 130,
        badge: "مميز",
        image: "",
        stock: 50,
        active: true
    }
];

// =====================================================
// FILE HELPERS
// =====================================================

function readJSON(file, fallback) {

    try {

        if (!fs.existsSync(file)) {
            return fallback;
        }

        const data = fs.readFileSync(
            file,
            "utf8"
        );

        if (!data.trim()) {
            return fallback;
        }

        return JSON.parse(data);

    } catch (error) {

        console.error(
            "JSON READ ERROR:",
            error
        );

        return fallback;
    }
}


function writeJSON(file, data) {

    try {

        fs.writeFileSync(
            file,
            JSON.stringify(
                data,
                null,
                2
            ),
            "utf8"
        );

        return true;

    } catch (error) {

        console.error(
            "JSON WRITE ERROR:",
            error
        );

        return false;
    }
}

// =====================================================
// INITIAL DATA
// =====================================================

let products = readJSON(
    PRODUCTS_FILE,
    defaultProducts
);

let orders = readJSON(
    ORDERS_FILE,
    []
);

// =====================================================
// FIX PRODUCTS
// =====================================================

if (!Array.isArray(products)) {

    products = [
        ...defaultProducts
    ];

    writeJSON(
        PRODUCTS_FILE,
        products
    );
}

// لو products.json فاضي
if (products.length === 0) {

    products = [
        ...defaultProducts
    ];

    writeJSON(
        PRODUCTS_FILE,
        products
    );
}

// =====================================================
// FIX ORDERS
// =====================================================

if (!Array.isArray(orders)) {

    orders = [];

    writeJSON(
        ORDERS_FILE,
        orders
    );
}

// =====================================================
// NORMALIZE PRODUCT
// =====================================================

function normalizeProduct(
    product,
    index = 0
) {

    return {

        id:
            Number(product.id) ||
            Date.now() + index,

        name:
            String(
                product.name || ""
            ),

        weight:
            String(
                product.weight || ""
            ),

        price:
            Number(product.price) || 0,

        badge:
            String(
                product.badge || ""
            ),

        image:
            String(
                product.image || ""
            ),

        stock:
            Math.max(
                0,
                Number(product.stock) || 0
            ),

        active:
            product.active !== false
    };
}

// =====================================================
// ADMIN AUTH
// =====================================================

function adminAuth(
    req,
    res,
    next
) {

    const auth =
        req.headers.authorization || "";

    // =================================================
    // TOKEN
    // =================================================

    if (
        auth === "Bearer admin-token"
    ) {

        return next();
    }

    // =================================================
    // BASIC AUTH
    // =================================================

    if (
        auth.startsWith("Basic ")
    ) {

        try {

            const encoded =
                auth.substring(6);

            const decoded =
                Buffer
                    .from(
                        encoded,
                        "base64"
                    )
                    .toString("utf8");

            const separator =
                decoded.indexOf(":");

            if (
                separator !== -1
            ) {

                const username =
                    decoded.substring(
                        0,
                        separator
                    );

                const password =
                    decoded.substring(
                        separator + 1
                    );

                if (
                    username ===
                        ADMIN_USERNAME &&
                    password ===
                        ADMIN_PASSWORD
                ) {

                    return next();
                }
            }

        } catch (error) {

            console.error(
                "AUTH ERROR:",
                error
            );
        }
    }

    // =================================================
    // UNAUTHORIZED
    // =================================================

    return res.status(401).json({

        success: false,

        message:
            "كلمة المرور أو بيانات الدخول غير صحيحة"

    });
}

// =====================================================
// STORE PAGE
// =====================================================

app.get(
    "/",
    (req, res) => {

        const storePath =
            path.join(
                __dirname,
                STORE_FILE
            );

        if (
            !fs.existsSync(storePath)
        ) {

            return res.status(404).send(`
                <div style="
                    font-family:Arial;
                    direction:rtl;
                    text-align:center;
                    padding:50px;
                ">
                    <h1>صفحة المتجر غير موجودة</h1>

                    <p>
                        تأكد أن الملف
                        <b>${STORE_FILE}</b>
                        موجود بجانب server.js
                    </p>
                </div>
            `);
        }

        res.sendFile(
            storePath
        );
    }
);

// =====================================================
// ADMIN PAGE
// =====================================================

app.get(
    "/admin",
    (req, res) => {

        const adminPath =
            path.join(
                __dirname,
                ADMIN_FILE
            );

        if (
            !fs.existsSync(adminPath)
        ) {

            return res.status(404).send(`
                <div style="
                    font-family:Arial;
                    direction:rtl;
                    text-align:center;
                    padding:50px;
                ">
                    <h1>صفحة الأدمن غير موجودة</h1>

                    <p>
                        تأكد أن الملف
                        <b>admin.html</b>
                        موجود بجانب server.js
                    </p>
                </div>
            `);
        }

        res.sendFile(
            adminPath
        );
    }
);

// =====================================================
// API TEST
// =====================================================

app.get(
    "/api",
    (req, res) => {

        res.json({

            success: true,

            message:
                "🌴 تمور آل عجلان API يعمل بشكل صحيح",

            products:
                "/api/products",

            login:
                "/api/login",

            adminProducts:
                "/api/admin/products",

            orders:
                "/api/orders",

            dashboard:
                "/api/dashboard",

            adminPage:
                "/admin"
        });
    }
);

// =====================================================
// LOGIN
// =====================================================

app.post(
    "/api/login",
    (req, res) => {

        const username =
            String(
                req.body.username || ""
            ).trim();

        const password =
            String(
                req.body.password || ""
            );

        if (
            username !==
                ADMIN_USERNAME ||
            password !==
                ADMIN_PASSWORD
        ) {

            return res.status(401).json({

                success: false,

                message:
                    "بيانات الدخول غير صحيحة"

            });
        }

        return res.json({

            success: true,

            token:
                "admin-token",

            username:
                ADMIN_USERNAME,

            message:
                "تم تسجيل الدخول بنجاح"

        });
    }
);

// =====================================================
// PUBLIC PRODUCTS
// =====================================================

app.get(
    "/api/products",
    (req, res) => {

        const publicProducts =
            products
                .filter(
                    product =>
                        product.active === true
                )
                .map(
                    normalizeProduct
                );

        res.json(
            publicProducts
        );
    }
);

// =====================================================
// ADMIN - GET PRODUCTS
// =====================================================

app.get(
    "/api/admin/products",
    adminAuth,
    (req, res) => {

        res.json({

            success: true,

            products:
                products.map(
                    normalizeProduct
                )

        });
    }
);

// =====================================================
// ADMIN - ADD PRODUCT
// =====================================================

app.post(
    "/api/admin/products",
    adminAuth,
    (req, res) => {

        const data =
            req.body || {};

        const name =
            String(
                data.name || ""
            ).trim();

        if (!name) {

            return res.status(400).json({

                success: false,

                message:
                    "اسم المنتج مطلوب"

            });
        }

        const newProduct = {

            id:
                Date.now(),

            name:
                name,

            weight:
                String(
                    data.weight || ""
                ),

            price:
                Math.max(
                    0,
                    Number(
                        data.price
                    ) || 0
                ),

            badge:
                String(
                    data.badge || ""
                ),

            image:
                String(
                    data.image || ""
                ),

            stock:
                Math.max(
                    0,
                    Number(
                        data.stock
                    ) || 0
                ),

            active:
                data.active !== false
        };

        products.push(
            newProduct
        );

        const saved =
            writeJSON(
                PRODUCTS_FILE,
                products
            );

        if (!saved) {

            return res.status(500).json({

                success: false,

                message:
                    "تعذر حفظ المنتج"

            });
        }

        res.json({

            success: true,

            message:
                "تم إضافة المنتج بنجاح",

            product:
                newProduct

        });
    }
);

// =====================================================
// ADMIN - UPDATE PRODUCT
// =====================================================

app.put(
    "/api/admin/products/:id",
    adminAuth,
    (req, res) => {

        const id =
            Number(
                req.params.id
            );

        const product =
            products.find(
                item =>
                    Number(item.id) === id
            );

        if (!product) {

            return res.status(404).json({

                success: false,

                message:
                    "المنتج غير موجود"

            });
        }

        const data =
            req.body || {};

        // الاسم
        if (
            data.name !== undefined
        ) {

            const name =
                String(
                    data.name
                ).trim();

            if (!name) {

                return res.status(400).json({

                    success: false,

                    message:
                        "اسم المنتج مطلوب"

                });
            }

            product.name =
                name;
        }

        // الوزن
        if (
            data.weight !== undefined
        ) {

            product.weight =
                String(
                    data.weight
                );
        }

        // السعر
        if (
            data.price !== undefined
        ) {

            product.price =
                Math.max(
                    0,
                    Number(
                        data.price
                    ) || 0
                );
        }

        // الشارة
        if (
            data.badge !== undefined
        ) {

            product.badge =
                String(
                    data.badge
                );
        }

        // الصورة
        if (
            data.image !== undefined
        ) {

            product.image =
                String(
                    data.image
                );
        }

        // المخزون
        if (
            data.stock !== undefined
        ) {

            product.stock =
                Math.max(
                    0,
                    Number(
                        data.stock
                    ) || 0
                );
        }

        // ظاهر / مخفي
        if (
            data.active !== undefined
        ) {

            product.active =
                Boolean(
                    data.active
                );
        }

        const saved =
            writeJSON(
                PRODUCTS_FILE,
                products
            );

        if (!saved) {

            return res.status(500).json({

                success: false,

                message:
                    "تعذر حفظ التعديل"

            });
        }

        res.json({

            success: true,

            message:
                "تم تعديل المنتج بنجاح",

            product:
                product

        });
    }
);

// =====================================================
// ADMIN - DELETE PRODUCT
// =====================================================

app.delete(
    "/api/admin/products/:id",
    adminAuth,
    (req, res) => {

        const id =
            Number(
                req.params.id
            );

        const index =
            products.findIndex(
                product =>
                    Number(product.id) === id
            );

        if (
            index === -1
        ) {

            return res.status(404).json({

                success: false,

                message:
                    "المنتج غير موجود"

            });
        }

        const deleted =
            products.splice(
                index,
                1
            )[0];

        const saved =
            writeJSON(
                PRODUCTS_FILE,
                products
            );

        if (!saved) {

            return res.status(500).json({

                success: false,

                message:
                    "تعذر حذف المنتج"

            });
        }

        res.json({

            success: true,

            message:
                "تم حذف المنتج بنجاح",

            product:
                deleted

        });
    }
);

// =====================================================
// CREATE ORDER
// =====================================================

app.post(
    "/api/orders",
    (req, res) => {

        const data =
            req.body || {};

        const customerName =
            String(
                data.customer_name || ""
            ).trim();

        const phone =
            String(
                data.phone || ""
            ).trim();

        const address =
            String(
                data.address || ""
            ).trim();

        const items =
            Array.isArray(
                data.items
            )
                ? data.items
                : [];

        if (
            !customerName ||
            !phone ||
            !address ||
            items.length === 0
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "بيانات الطلب ناقصة"

            });
        }

        let total = 0;

        const finalItems = [];

        // =================================================
        // CHECK PRODUCTS
        // =================================================

        for (
            const item of items
        ) {

            const product =
                products.find(
                    p =>
                        Number(p.id) ===
                        Number(
                            item.product_id
                        )
                );

            if (!product) {

                return res.status(400).json({

                    success: false,

                    message:
                        "أحد المنتجات غير موجود"

                });
            }

            if (
                product.active !== true
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        `المنتج ${product.name} غير متاح`

                });
            }

            const quantity =
                Math.max(
                    1,
                    Number(
                        item.quantity
                    ) || 1
                );

            if (
                quantity >
                product.stock
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        `المخزون غير كافٍ للمنتج ${product.name}`

                });
            }

            const price =
                Number(
                    product.price
                ) || 0;

            total +=
                price *
                quantity;

            finalItems.push({

                product_id:
                    product.id,

                product_name:
                    product.name,

                quantity:
                    quantity,

                price:
                    price,

                weight:
                    product.weight

            });
        }

        // =================================================
        // DECREASE STOCK
        // =================================================

        finalItems.forEach(
            item => {

                const product =
                    products.find(
                        p =>
                            Number(p.id) ===
                            Number(
                                item.product_id
                            )
                    );

                if (product) {

                    product.stock =
                        Math.max(
                            0,
                            product.stock -
                            item.quantity
                        );
                }
            }
        );

        // =================================================
        // ORDER ID
        // =================================================

        const newId =
            orders.length
                ? Math.max(
                    ...orders.map(
                        order =>
                            Number(order.id) || 0
                    )
                ) + 1
                : 1;

        // =================================================
        // ORDER
        // =================================================

        const order = {

            id:
                newId,

            customer_name:
                customerName,

            phone:
                phone,

            address:
                address,

            items:
                finalItems,

            total:
                total,

            status:
                "جديد",

            created_at:
                new Date().toLocaleString(
                    "ar-EG"
                )
        };

        orders.push(
            order
        );

        const ordersSaved =
            writeJSON(
                ORDERS_FILE,
                orders
            );

        const productsSaved =
            writeJSON(
                PRODUCTS_FILE,
                products
            );

        if (
            !ordersSaved ||
            !productsSaved
        ) {

            return res.status(500).json({

                success: false,

                message:
                    "حدث خطأ أثناء حفظ الطلب"

            });
        }

        res.json({

            success: true,

            message:
                "تم تسجيل الطلب بنجاح",

            order:
                order

        });
    }
);

// =====================================================
// ADMIN - GET ORDERS
// =====================================================

app.get(
    "/api/orders",
    adminAuth,
    (req, res) => {

        res.json({

            success: true,

            orders:
                orders

        });
    }
);

// =====================================================
// ADMIN - DASHBOARD
// =====================================================

app.get(
    "/api/dashboard",
    adminAuth,
    (req, res) => {

        const activeProducts =
            products.filter(
                product =>
                    product.active === true
            );

        const customers = [
            ...new Set(
                orders.map(
                    order =>
                        order.phone
                )
            )
        ];

        const sales =
            orders.reduce(
                (
                    total,
                    order
                ) => {

                    return (
                        total +
                        (
                            Number(
                                order.total
                            ) || 0
                        )
                    );

                },
                0
            );

        res.json({

            success: true,

            productsCount:
                activeProducts.length,

            allProductsCount:
                products.length,

            ordersCount:
                orders.length,

            customersCount:
                customers.length,

            salesCount:
                sales
        });
    }
);

// =====================================================
// 404 API
// =====================================================

app.use(
    "/api",
    (req, res) => {

        res.status(404).json({

            success: false,

            message:
                "API غير موجود",

            path:
                req.originalUrl
        });
    }
);

// =====================================================
// ERROR HANDLER
// =====================================================

app.use(
    (
        error,
        req,
        res,
        next
    ) => {

        console.error(
            "SERVER ERROR:",
            error
        );

        res.status(500).json({

            success: false,

            message:
                "حدث خطأ داخل السيرفر"

        });
    }
);

// =====================================================
// START SERVER
// =====================================================

app.listen(
    PORT,
    () => {

        console.clear();

        console.log(
            "======================================"
        );

        console.log(
            "🌴 تمور آل عجلان"
        );

        console.log(
            "======================================"
        );

        console.log(
            "✅ SERVER READY"
        );

        console.log(
            `🌐 STORE: http://localhost:${PORT}`
        );

        console.log(
            `👑 ADMIN: http://localhost:${PORT}/admin`
        );

        console.log(
            `🔌 API: http://localhost:${PORT}/api/products`
        );

        console.log(
            `👤 USER: ${ADMIN_USERNAME}`
        );

        console.log(
            `🔑 PASS: ${ADMIN_PASSWORD}`
        );

        console.log(
            `📦 PRODUCTS: ${products.length}`
        );

        console.log(
            `🧾 ORDERS: ${orders.length}`
        );

        console.log(
            "======================================"
        );
    }
);