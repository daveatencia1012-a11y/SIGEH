-- =============================================
-- SIGEH — Inicialización de la base de datos
-- =============================================
-- Creado para MySQL 8.0
-- Ejecutado automáticamente al levantar el contenedor
-- si el volume está vacío.
-- =============================================

CREATE DATABASE IF NOT EXISTS `sigeh`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `sigeh`;

-- ---------------------------------------------------------
-- 1. USUARIOS
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `usuarios` (
  `id`         INT             NOT NULL AUTO_INCREMENT,
  `nombre`     VARCHAR(100)    NOT NULL,
  `email`      VARCHAR(100)    NOT NULL UNIQUE,
  `pass`       VARCHAR(255)    NOT NULL COMMENT 'Base64 del password (compatible con frontend actual)',
  `rol`        ENUM('Administrador','Médico','Recepcionista') NOT NULL,
  `estado`     ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo',
  `created_at` TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_usuarios_email` (`email`),
  INDEX `idx_usuarios_rol` (`rol`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 2. PACIENTES
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `pacientes` (
  `id`         INT             NOT NULL AUTO_INCREMENT,
  `nombre`     VARCHAR(150)    NOT NULL,
  `documento`  VARCHAR(20)     NOT NULL UNIQUE,
  `telefono`   VARCHAR(20)     NOT NULL,
  `email`      VARCHAR(100)    DEFAULT NULL,
  `nacimiento` DATE            DEFAULT NULL,
  `genero`     ENUM('Masculino','Femenino','Otro') DEFAULT NULL,
  `eps`        VARCHAR(100)    DEFAULT NULL,
  `created_at` TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_pacientes_documento` (`documento`),
  INDEX `idx_pacientes_nombre` (`nombre`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 3. CITAS
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `citas` (
  `id`           INT             NOT NULL AUTO_INCREMENT,
  `paciente_id`  INT             NOT NULL,
  `especialidad` VARCHAR(100)    NOT NULL,
  `medico`       VARCHAR(100)    NOT NULL,
  `fecha`        DATE            NOT NULL,
  `hora`         TIME            NOT NULL,
  `estado`       ENUM('Pendiente','Confirmada','Cancelada','Atendida') NOT NULL DEFAULT 'Pendiente',
  `observaciones` TEXT           DEFAULT NULL,
  `created_at`   TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_citas_fecha` (`fecha`),
  INDEX `idx_citas_medico` (`medico`),
  INDEX `idx_citas_estado` (`estado`),
  CONSTRAINT `fk_citas_paciente`
    FOREIGN KEY (`paciente_id`) REFERENCES `pacientes` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 4. FACTURAS
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `facturas` (
  `id`          INT             NOT NULL AUTO_INCREMENT,
  `paciente_id` INT             NOT NULL,
  `medico`      VARCHAR(100)    NOT NULL,
  `fecha`       DATE            NOT NULL,
  `subtotal`    DECIMAL(12,2)   NOT NULL DEFAULT 0.00,
  `iva`         DECIMAL(12,2)   NOT NULL DEFAULT 0.00,
  `total`       DECIMAL(12,2)   NOT NULL DEFAULT 0.00,
  `estado`      ENUM('Pendiente','Pagada','Anulada') NOT NULL DEFAULT 'Pendiente',
  `metodo_pago` ENUM('Efectivo','Tarjeta débito','Tarjeta crédito','Seguro médico','Transferencia') DEFAULT NULL,
  `created_at`  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_facturas_fecha` (`fecha`),
  INDEX `idx_facturas_estado` (`estado`),
  CONSTRAINT `fk_facturas_paciente`
    FOREIGN KEY (`paciente_id`) REFERENCES `pacientes` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 5. DETALLE DE SERVICIOS DE CADA FACTURA
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `factura_servicios` (
  `id`             INT             NOT NULL AUTO_INCREMENT,
  `factura_id`     INT             NOT NULL,
  `descripcion`    VARCHAR(255)    NOT NULL,
  `cantidad`       INT             NOT NULL DEFAULT 1,
  `valor_unitario` DECIMAL(12,2)   NOT NULL DEFAULT 0.00,
  `subtotal`       DECIMAL(12,2)   NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_factserv_factura`
    FOREIGN KEY (`factura_id`) REFERENCES `facturas` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- DATOS SEMILLA — Usuarios de prueba
-- Corresponde a las credenciales que aparecen en el login
-- ---------------------------------------------------------
INSERT INTO `usuarios` (`nombre`, `email`, `pass`, `rol`, `estado`) VALUES
  ('Administrador SIGEH', 'admin@hospital.com', 'QWRtaW4xMjM=',   'Administrador',  'Activo'),
  ('Dr. Médico General',  'medico@hospital.com', 'TWVkaWNvNDU2', 'Médico',         'Activo'),
  ('Recepcionista SIGEH', 'recep@hospital.com',  'UmVjZXA3ODk=',  'Recepcionista',  'Activo');
