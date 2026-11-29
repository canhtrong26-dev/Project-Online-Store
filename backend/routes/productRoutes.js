const express = require('express');
const router = express.Router();
const { getAll, create, update, remove ,getOne} = require('../controllers/productController');
const { verifyAdmin } = require('../middlewares/auth');  
const validate = require('../middlewares/validate');
const { productSchema } = require('../validators/productValidator');


router.get('/', getAll);         //ai cũng có thể xem             
router.get('/:id', getOne)
router.post('/', verifyAdmin, validate(productSchema), create);        // chỉ admin
router.put('/:id', verifyAdmin, validate(productSchema), update);      // chỉ admin
router.delete('/:id', verifyAdmin, remove);   // chỉ admin

module.exports = router;