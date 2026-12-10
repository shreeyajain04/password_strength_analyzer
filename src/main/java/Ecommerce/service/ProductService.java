package Ecommerce.service;

import Ecommerce.dto.ProductDto;
import Ecommerce.entity.ProductEntity;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class ProductService {
    //Dummy data
    private List<ProductEntity> productList = new ArrayList<>();

    //CREATE
    public ProductDto addProduct(ProductDto dto){
        ProductEntity entity = new ProductEntity();
        entity.setId(dto.getId());
        entity.setName(dto.getName());
        entity.setPrice(dto.getPrice());
        entity.setQuantity(dto.getQuantity());
        productList.add(entity);
        return dto;
    }

    //Read
    public List<ProductDto> getAllProducts(){
        List<ProductDto> dtoList = new ArrayList<>();

        for(ProductEntity entity: productList){
            ProductDto dto = new ProductDto();
            dto.setId(entity.getId());
            dto.setName(entity.getName());
            dto.setPrice(entity.getPrice());
            dto.setQuantity(entity.getQuantity());

            dtoList.add(dto);
        }
        return dtoList;
    }

    //Read by ID
    public ProductDto getProductById(int id){
        for(ProductEntity entity: productList){
            if(entity.getId()==id){
                ProductDto dto = new ProductDto();
                dto.setId(entity.getId());
                dto.setName(entity.getName());
                dto.setPrice(entity.getPrice());
                dto.setQuantity(entity.getQuantity());

                return dto;
            }
        }
        return null;
    }

    public ProductDto updateProduct(int id, ProductDto dto){
        for (ProductEntity entity: productList){
            if(entity.getId()==id){
                entity.setName(dto.getName());
                entity.setPrice(dto.getPrice());
                entity.setQuantity(dto.getQuantity());
                return dto;
            }
        }
        return null;
    }
    //Delete
    public String deleteProduct(int id){
        for(ProductEntity entity: productList){
            if(entity.getId()==id){
                productList.remove(entity);
                return "Product deleted";
            }
        }
        return "product not found";
    }
}

